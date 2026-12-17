# SafeHer

Safety, health and legal rights for women in India, in one place.

![SafeHer home page](docs/home.png)

## What it does

- **SOS:** one tap starts a three-second countdown, finds your location and opens a screen to call 112, or to message your contacts by SMS or WhatsApp. It works without an account.
- **Safety:** save up to five emergency contacts and write your own alert. Sign in to sync them across devices.
- **Your rights:** 13 Indian laws in plain language, with search, plus national helplines.
- **Breast health:** a guided self-check and a symptom checklist.
- **Ultrasound demo:** a small neural network that runs in the browser, shown with its real error rate.
- **BMI:** live sliders, metric or imperial, with WHO and Asian cut-offs.
- **Assistant:** answers from Google Gemini, or from a built-in set when Gemini isn't available.
- **Quick exit**, dark mode, and layouts for phones and desktops.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. Nothing else is required. To switch on accounts, AI answers, SMS or email, copy `server/.env.example` to `server/.env` and fill in the parts you want.

| Command | What it does |
| --- | --- |
| `npm run dev` | Site on port 5173 and API on port 4000, with live reload |
| `npm test` | All tests. The first run downloads a temporary MongoDB |
| `npm run build` | Builds the site into `frontend/dist` |
| `npm start` | Serves the built site and API together on port 4000 |

## Put it online

### Vercel

1. Push this repository to GitHub and import it at [vercel.com/new](https://vercel.com/new).
2. Keep the root directory as it is. `vercel.json` has the build settings.
3. Add the settings you need from the table below, then deploy.

### Render

1. Choose **New > Blueprint** and pick this repository. `render.yaml` sets everything up.
2. Fill in any settings you need. Leave the rest empty.

Free Render services sleep when idle, so the first visit can take about a minute.

### Other Node hosts

Build with `npm install --include=dev && npm run build`, start with `npm start`, and set `NODE_ENV=production`.

### Settings

| Setting | Switches on |
| --- | --- |
| `MONGO_URL` and `TOKEN_KEY` | Accounts and syncing. In MongoDB Atlas, allow access from `0.0.0.0/0`, because these hosts don't have a fixed address |
| `GEMINI_API_KEY` | AI answers in the assistant |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` | Automatic SOS texts for signed-in users |
| `BREVO_API_KEY` and `EMAIL_FROM` | Password reset and contact form emails |
| `APP_URL` | Correct password-reset links on a custom domain |

## How it's built

```
frontend/   React and Vite
server/     Express API with MongoDB
shared/     Rules used by both, such as phone numbers and the SOS message
ml/         Training script for the ultrasound model
api/        Entry point for Vercel
```

The site and API share one address, so sign-in uses a first-party, HTTP-only cookie and needs no CORS setup.

## The ultrasound model

`ml/train.py` trains three small CNNs on [BreastMNIST](https://medmnist.com/) (780 ultrasound images, CC BY 4.0) and averages them. `frontend/src/lib/classifier.js` runs them in plain JavaScript, so images never leave the device. A test checks that the browser and PyTorch give the same scores.

| On 156 held-out images | |
| --- | --- |
| AUC | 0.915 |
| Accuracy | 86.5% |
| Cancers caught (sensitivity) | 85.7% |
| Non-cancers correct (specificity) | 86.8% |

A second check turns away images that don't look like the training ultrasounds. It isn't perfect: some greyscale photos still get through.

**This is a learning demo. It must not be used for medical decisions.**

## Limits

- SafeHer is not an emergency service. In an emergency, call 112.
- Rate limits are counted in memory, so on Vercel they apply to each running instance.
- Twilio trial accounts can only text numbers you have verified.

## Credits

Built by [Nithesh Naik](https://www.linkedin.com/in/nithesh-naik-a75621291/).

Data: Yang et al., *MedMNIST v2*, Scientific Data, 2023. Original images: Al-Dhabyani et al., *Dataset of breast ultrasound images*, Data in Brief, 2020.
