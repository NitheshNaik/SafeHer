"""Train the SafeHer breast-ultrasound demo model and export it for the browser.

Data:  BreastMNIST 64x64 (MedMNIST v2, CC BY 4.0), 780 ultrasound images.
Model: an average of three tiny CNNs. Batch-norm is folded into the convolutions
       on export, so the browser only needs conv, ReLU, max-pool, mean and dense.

    python -m venv .venv && .venv/Scripts/activate   # or: source .venv/bin/activate
    pip install -r requirements.txt
    python train.py

The seeds and the decision threshold are fixed using the train/validation splits.
The test split is only read once, at the end, to produce the published metrics.
"""
import argparse
import json
import urllib.request
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image

URL = "https://zenodo.org/records/10519652/files/breastmnist_64.npz?download=1"
ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "frontend" / "public" / "model"
FIXTURE = ROOT.parent / "frontend" / "tests" / "fixtures"
CHANNELS = [16, 32, 48, 64]
SEEDS = [0, 1, 2]
EPOCHS = 90


class Net(nn.Module):
    def __init__(self):
        super().__init__()
        sizes = [1] + CHANNELS
        self.convs = nn.ModuleList(nn.Conv2d(a, b, 3, padding=1) for a, b in zip(sizes, sizes[1:]))
        self.norms = nn.ModuleList(nn.BatchNorm2d(c) for c in CHANNELS)
        self.fc = nn.Linear(CHANNELS[-1], 1)

    def features(self, x):
        for conv, norm in zip(self.convs, self.norms):
            x = F.max_pool2d(F.relu(norm(conv(x))), 2)
        return x.mean((2, 3))

    def forward(self, x):
        return self.fc(F.dropout(self.features(x), 0.3, self.training)).squeeze(1)


def normalise(images):
    return torch.from_numpy(images.astype(np.float32) / 255.0).unsqueeze(1)


def augment(x):
    """Random flip, small rotation, zoom, shift, brightness and contrast."""
    n = len(x)
    angle = (torch.rand(n) - 0.5) * 0.35
    scale = 1 + (torch.rand(n) - 0.5) * 0.3
    flip = torch.where(torch.rand(n) < 0.5, -1.0, 1.0)
    theta = torch.zeros(n, 2, 3)
    theta[:, 0, 0] = torch.cos(angle) * scale * flip
    theta[:, 0, 1] = -torch.sin(angle) * scale
    theta[:, 1, 0] = torch.sin(angle) * scale * flip
    theta[:, 1, 1] = torch.cos(angle) * scale
    theta[:, :, 2] = (torch.rand(n, 2) - 0.5) * 0.2
    x = F.grid_sample(x, F.affine_grid(theta, x.shape, align_corners=False),
                      padding_mode="reflection", align_corners=False)
    gain = 1 + (torch.rand(n, 1, 1, 1) - 0.5) * 0.4
    return (x * gain + (torch.rand(n, 1, 1, 1) - 0.5) * 0.15).clamp(0, 1)


def auc(y, p):
    order = np.argsort(p, kind="mergesort")
    ranks = np.empty(len(p))
    ranks[order] = np.arange(1, len(p) + 1)
    for v in np.unique(p):
        ranks[p == v] = ranks[p == v].mean()
    pos = y.sum()
    return (ranks[y == 1].sum() - pos * (pos + 1) / 2) / (pos * (len(y) - pos))


def layout_stats(image):
    """Describes brightness layout, symmetry and texture. Mirrored in classifier.js."""
    g = image.astype(np.float64) / 255
    blocks = g.reshape(8, 8, 8, 8)
    rows, cols = blocks.mean((1, 2, 3)), blocks.mean((0, 1, 3))
    left, right = cols[:4], cols[:3:-1]
    local = blocks.std((1, 3))
    return np.r_[rows, left + right, np.abs(left - right), g.std(),
                 np.abs(np.diff(g, axis=1)).mean(), np.abs(np.diff(g, axis=0)).mean(),
                 local.mean(), local.std(), (g < 0.04).mean(), (g > 0.96).mean()]


def train_one(seed, xtr, ytr, xva, yva):
    torch.manual_seed(seed)
    net = Net()
    opt = torch.optim.AdamW(net.parameters(), lr=2e-3, weight_decay=2e-2)
    steps = EPOCHS * ((len(xtr) + 31) // 32)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, total_steps=steps)
    pos_weight = (len(ytr) - ytr.sum()) / ytr.sum()
    for _ in range(EPOCHS):
        net.train()
        for idx in torch.randperm(len(xtr)).split(32):
            if len(idx) < 2:
                sched.step()
                continue
            target = ytr[idx] * 0.95 + 0.025
            loss = F.binary_cross_entropy_with_logits(net(augment(xtr[idx])), target, pos_weight=pos_weight)
            opt.zero_grad()
            loss.backward()
            opt.step()
            sched.step()
    net.eval()
    with torch.no_grad():
        print(f"seed {seed}: validation AUC {auc(yva.numpy(), net(xva).numpy()):.3f}")
    return net


def fold(net):
    """Merge each batch-norm into the convolution before it."""
    tensors = []
    for conv, bn in zip(net.convs, net.norms):
        scale = bn.weight / torch.sqrt(bn.running_var + bn.eps)
        tensors.append(conv.weight * scale.view(-1, 1, 1, 1))
        tensors.append((conv.bias - bn.running_mean) * scale + bn.bias)
    return [t.detach().numpy().astype("<f4") for t in [*tensors, net.fc.weight, net.fc.bias]]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=ROOT / "data" / "breastmnist_64.npz")
    args = parser.parse_args()
    if not args.data.exists():
        args.data.parent.mkdir(parents=True, exist_ok=True)
        print("Downloading BreastMNIST...")
        urllib.request.urlretrieve(URL, args.data)
    data = np.load(args.data)

    # MedMNIST labels are 0 = malignant, 1 = normal/benign. We predict malignant.
    split = lambda s: (normalise(data[f"{s}_images"]),
                       torch.from_numpy(1.0 - data[f"{s}_labels"].ravel().astype(np.float32)))
    (xtr, ytr), (xva, yva), (xte, yte) = split("train"), split("val"), split("test")
    nets = [train_one(s, xtr, ytr, xva, yva) for s in SEEDS]

    with torch.no_grad():
        prob = lambda x: torch.stack([torch.sigmoid(n(x)) for n in nets]).mean(0).numpy()
        ptr, pva, pte = prob(xtr), prob(xva), prob(xte)

    # Threshold: best balanced accuracy on train + validation.
    y_fit, p_fit = np.r_[ytr, yva], np.r_[ptr, pva]
    grid = np.linspace(0.2, 0.8, 61)
    bal = [((p_fit >= t)[y_fit == 1].mean() + (p_fit < t)[y_fit == 0].mean()) / 2 for t in grid]
    threshold = float(round(np.mean(grid[np.isclose(bal, max(bal))]), 2))

    # "Is this even an ultrasound?": Mahalanobis distance from the training images' layout.
    # A classifier scores anything, even a blank image, so unfamiliar ones are turned away.
    stats = {s: np.stack([layout_stats(i) for i in data[f"{s}_images"]]) for s in ("train", "val", "test")}
    mean = stats["train"].mean(0)
    inverse = np.linalg.inv(np.cov(stats["train"].T) + 1e-5 * np.eye(len(mean)))
    dist = lambda f: np.sqrt(np.einsum("ij,jk,ik->i", f - mean, inverse, f - mean) / len(mean))
    limit = float(np.quantile(dist(np.r_[stats["train"], stats["val"]]), 0.98))

    y, hit = yte.numpy(), pte >= threshold
    metrics = {
        "testImages": len(y),
        "auc": round(float(auc(y, pte)), 3),
        "accuracy": round(float((hit == (y == 1)).mean()), 3),
        "sensitivity": round(float(hit[y == 1].mean()), 3),
        "specificity": round(float((~hit[y == 0]).mean()), 3),
    }
    print("validation AUC", round(auc(yva.numpy(), pva), 3), "| threshold", threshold)
    print("test", metrics, "| flagged as unfamiliar:", float((dist(stats["test"]) > limit).mean()), "limit", limit)

    OUT.mkdir(parents=True, exist_ok=True)
    FIXTURE.mkdir(parents=True, exist_ok=True)
    weights = [fold(n) for n in nets]
    np.concatenate([t.ravel() for w in weights for t in w]).astype("<f4").tofile(OUT / "ultrasound.bin")
    (OUT / "ultrasound.json").write_text(json.dumps({
        "size": 64, "channels": CHANNELS, "models": len(nets), "threshold": threshold,
        "familiarity": {"mean": [float(f"{v:.7g}") for v in mean],
                        "inverse": [float(f"{v:.7g}") for v in inverse.ravel()], "limit": round(limit, 4)},
        "metrics": metrics,
    }))

    # Sample images (from the test split) for visitors, and a parity fixture for the JS tests.
    picks = {"benign": np.where((y == 0) & ~hit)[0], "malignant": np.where((y == 1) & hit)[0]}
    samples = [int(picks["benign"][3]), int(picks["malignant"][3]), int(picks["benign"][11])]
    for n, i in enumerate(samples, 1):
        Image.fromarray(data["test_images"][i]).save(OUT / f"sample-{n}.png")
    (FIXTURE / "ultrasound.json").write_text(json.dumps([
        {"pixels": data["test_images"][i].ravel().tolist(), "probability": float(pte[i]),
         "distance": float(dist(stats["test"])[i])} for i in samples]))


if __name__ == "__main__":
    main()
