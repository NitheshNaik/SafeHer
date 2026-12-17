// Runs before the page paints, so a saved theme doesn't flash the wrong colours.
(function () {
  var theme;
  try {
    theme = localStorage.getItem("safeher.theme");
  } catch (_) {}
  if (theme !== "light" && theme !== "dark") {
    theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = theme;
})();
