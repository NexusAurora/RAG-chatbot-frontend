<div align="center">

# ✨ Company Knowledge Assistant

### Your team's documents, ready to answer questions.

<p>A clean, responsive chat workspace for asking questions about company knowledge, with answers linked back to their source documents.</p>

<img src="docs/images/knowledge-assistant-overview.svg" alt="Illustration of company documents flowing into an AI chat assistant with cited answers" width="760" />

<br />

![React](https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind_CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=222)

</div>

---

## 🌈 What is this?

Company Knowledge Assistant is the frontend for a document-grounded AI chat app. A team can add company files, ask questions in everyday language, and inspect the document excerpts that support an answer. The interface brings the conversation and knowledge base together in one workspace.

## 🚀 What makes it special?

| Feature | What it does |
| --- | --- |
| 💬 **Document-grounded chat** | Sends questions and conversation history to the API and displays the assistant's response. |
| 🔎 **Visible sources** | Shows source filenames, match scores, and expandable excerpts alongside answers. |
| 📚 **Simple document management** | Uploads PDF, DOCX, TXT, MD, and CSV files; tracks processing progress and lets you open or remove files. |
| 🧠 **Conversation context control** | Adjusts the context window; older turns can be summarized when the limit is reached. |
| 🎛️ **Personalized answers** | Save custom behavior preferences for the assistant. |
| 📱 **Responsive workspace** | Adapts the chat and document panels for smaller screens. |

## 🖼️ A quick tour

The workspace is designed around two useful views:

- **Chat:** start with suggested questions, follow the conversation, and review cited evidence.
- **Knowledge base:** upload files and see whether each one is queued, processing, ready, or failed.

The overview image above illustrates this flow. When running the app, the live interface also shows your own document list and conversations.

## 🧰 Frontend toolkit

| Tool | Role in this frontend |
| --- | --- |
| **React 18** | Builds the interactive chat, settings, and document-management interface. |
| **Vite 6** | Runs the local development server and creates production builds. |
| **JavaScript (ES modules)** | Implements UI behavior and API requests. |
| **Tailwind CSS 3** | Available for utility-based styling; the current visual design is primarily written in `src/style.css`. |
| **PostCSS + Autoprefixer** | Processes the CSS pipeline and adds browser prefixes. |
| **DM Sans + Manrope** | Typography loaded from Google Fonts. |

## ⚡ Run it locally

**You will need** Node.js and npm, plus the project backend running at `http://localhost:8000` (the default API address).

```bash
# From the frontend directory
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

To point the frontend at a different API, create a `.env` file in this directory:

```env
VITE_API_URL=http://localhost:8000/api
```

The frontend reads `VITE_API_URL`; when it is unset, it uses `http://localhost:8000/api`.

## 📦 Build for production

```bash
npm run build
npm run preview
```

Vite writes the production bundle to `dist/`. `npm run preview` serves that build locally for a quick review.

## 🗂️ Project map

```text
frontend/
├── docs/images/                    # README illustration
├── src/
│   ├── App.jsx                     # Chat, uploads, citations, and settings
│   ├── main.jsx                    # React application entry point
│   └── style.css                   # Layout, colors, and responsive styles
├── index.html                      # HTML shell and page title
├── package.json                    # Dependencies and npm scripts
├── tailwind.config.js
├── postcss.config.js
└── vite.config.js
```

## 🔌 How the frontend talks to the backend

The UI makes JSON and file-upload requests to the API base URL. It loads the document list and assistant settings, sends chat questions, and uses the returned citations to render source excerpts. The document list refreshes periodically so processing status stays current.

| Action | API route |
| --- | --- |
| List / upload documents | `GET /documents` · `POST /documents` |
| View / delete a document | `GET /documents/{id}/content` · `DELETE /documents/{id}` |
| Ask a question | `POST /chat` |
| Read / update context window | `GET /settings/context` · `PUT /settings/context` |
| Read / update assistant behavior | `GET /settings/behavior` · `PUT /settings/behavior` |

## 📝 Notes

- Supported upload extensions shown by the interface: **PDF, DOCX, TXT, MD, and CSV** (up to 25 MB).
- The frontend expects the backend to provide processing state, chat responses, and citations.
- Uploaded content and chat behavior depend on the backend configuration and services.

<div align="center">

**Built to make internal knowledge easier to find, understand, and verify.** 💜

</div>
