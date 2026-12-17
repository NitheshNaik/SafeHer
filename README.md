# SafeHer

SafeHer is a web app for women in India that brings emergency help, legal rights and health guidance into one place. It is built around one idea: help should work before you sign up. SOS, helplines, rights and health tools are open to everyone, and an account only adds syncing between devices.

## Features

| Feature | What it does |
| --- | --- |
| **SOS** | A three-second countdown, then your location and one-tap options to call 112 or message your contacts by SMS or WhatsApp |
| **Emergency contacts** | Up to five contacts and a custom alert, saved on the device and synced if you sign in |
| **Automatic texts** | For signed-in users, the server can also text every contact through Twilio |
| **Your rights** | 13 Indian laws in plain language, with search and topic filters, plus national helplines |
| **Breast health** | A five-step self-check guide and a symptom checklist |
| **Ultrasound demo** | A small neural network that scores ultrasound images inside the browser |
| **BMI** | Live sliders in metric or imperial, with WHO and Asian cut-offs |
| **Assistant** | Answers from Google Gemini, with built-in answers when it isn't available |
| **Quick exit** | Leaves the site at once and opens a neutral page |

The site also has light and dark themes, works on phones and desktops, and respects reduced-motion settings.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8, plain CSS, Lucide icons |
| Backend | Node.js 22, Express 5 |
| Database | MongoDB with Mongoose 9 |
| Sign-in | JSON Web Tokens in HTTP-only cookies, bcrypt password hashing |
| Machine learning | PyTorch for training, plain JavaScript for running the model |
| External services | Google Gemini (assistant), Twilio (SMS), Brevo (email) |
| Testing | Node's built-in test runner, in-memory MongoDB |
| Hosting | Vercel or Render |

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI[React app]
        LS[(Local storage)]
        ML[Ultrasound model]
    end

    subgraph Server
        API[Express API]
    end

    UI <--> LS
    UI --> ML
    UI -- "/api" --> API
    API --> DB[(MongoDB)]
    API --> G[Gemini]
    API --> T[Twilio]
    API --> B[Brevo]
```

### Project structure

```
frontend/       React app
  src/pages/        One file per page
  src/components/   Header, SOS dialog, assistant and other shared parts
  src/lib/          App state, BMI, laws, model runner and API client
server/         Express API
  src/routes/       Sign-in, safety, and public endpoints
  src/lib/          Sessions, rate limits, SMS, email and assistant
  src/models/       User and Message
shared/         Rules used by both sides, such as phone numbers and the SOS message
ml/             Training script for the ultrasound model
api/            Entry point for Vercel
```

### How it fits together

**One address for the site and API.** On Vercel, the site is static and the API runs as a serverless function. On Render and similar hosts, one Express server handles both. Either way the sign-in cookie is first-party, and no CORS setup is needed.

**The device comes first.** Contacts are saved in the browser before anything else, so SOS doesn't depend on an account or a working database. If a change can't reach the server, it is kept and synced on the next visit.

**Every outside service is optional.** The API reports which services are configured, and the site adapts. With no settings at all, everything except accounts, the contact form, SMS and email still works.

**Shared rules.** The browser and server use the same code to check phone numbers and write the SOS message, so they can't disagree.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Status and available features |
| POST | `/api/auth/signup`, `/login`, `/logout` | Account access |
| GET, DELETE | `/api/auth/me` | View or delete the signed-in account |
| POST | `/api/auth/forgot-password`, `/reset-password` | Password reset by email |
| PUT | `/api/safety` | Save contacts and the SOS message |
| POST | `/api/sos` | Text the user's saved contacts |
| POST | `/api/chat` | Ask the assistant |
| POST | `/api/contact` | Send a message to the site owner |

## Security and privacy

- Passwords are hashed with bcrypt, and resetting one signs out every other session.
- Reset links expire after an hour, work once, and are stored only as a hash.
- SOS texts go only to the user's own saved contacts. The browser can't choose other numbers.
- Sign-in, SOS, chat and contact requests are rate limited. On serverless hosts, limits apply per running instance.
- A content security policy and other protective headers are sent on every page.
- Ultrasound images are never uploaded. Locations aren't stored.

## The ultrasound model

`ml/train.py` trains three small convolutional networks on [BreastMNIST](https://medmnist.com/), a public set of 780 breast ultrasound images, and averages their scores. The weights are exported to a 560 KB file, and `frontend/src/lib/classifier.js` runs them without any machine-learning library. A test checks that the browser and PyTorch give the same scores.

| Result on 156 held-out images | |
| --- | --- |
| AUC | 0.915 |
| Accuracy | 86.5% |
| Cancers caught (sensitivity) | 85.7% |
| Non-cancers correct (specificity) | 86.8% |

A second check turns away images that don't look like the training ultrasounds, though some greyscale photos still get through.

**This is a learning demo and must not be used for medical decisions.**

## Running it locally

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173. To switch on accounts, AI answers, SMS or email, copy `server/.env.example` to `server/.env` and fill in the parts you want.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Site and API with live reload |
| `npm test` | All tests. The first run downloads a temporary MongoDB |
| `npm run build` | Build the site |
| `npm start` | Serve the built site and API together |

## Deployment

- **Vercel:** import the repository. `vercel.json` has the build settings.
- **Render:** create a Blueprint from the repository. `render.yaml` sets up the service.

Add the settings listed in `server/.env.example` in the host's dashboard.

## Disclaimer

SafeHer is a personal project, not an emergency service. It gives general information, not medical or legal advice. In an emergency in India, call **112**.

## Credits

Built by [Nithesh Naik](https://www.linkedin.com/in/nithesh-naik-a75621291/).

Ultrasound data (CC BY 4.0): Yang et al., *MedMNIST v2*, Scientific Data, 2023. Original images: Al-Dhabyani et al., *Dataset of breast ultrasound images*, Data in Brief, 2020.
