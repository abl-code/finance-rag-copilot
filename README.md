<a id="readme-top"></a>

<br />
<div align="center">

<h1 align="center">💰 Finance RAG Copilot</h1>

<p align="center">
  Local AI-powered financial document analysis using Ollama + FastAPI + React + ChromaDB
  <br />
  Fully Offline • No OpenAI API Required
  <br />
  <br />
  <a href="http://localhost:5173"><strong>Frontend »</strong></a>
  ·
  <a href="http://localhost:8000/docs"><strong>API Docs »</strong></a>
</p>

</div>

---

# 📚 Table of Contents

- [About The Project](#-about-the-project)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Installation](#-installation)
- [Running The Project](#-running-the-project)
- [API Endpoints](#-api-endpoints)
- [Usage](#-usage)
- [Roadmap](#-roadmap)
- [Screenshots](#-screenshots)
- [License](#-license)

---

# 🚀 About The Project

Finance RAG Copilot is a fully local AI-powered financial assistant that allows users to upload financial PDFs such as:

- Bank statements
- Expense reports
- Transaction histories
- Financial summaries

The application uses:

- Retrieval-Augmented Generation (RAG)
- Ollama local LLMs
- ChromaDB vector storage
- LangChain pipelines

to answer natural language questions about uploaded financial documents.

Everything runs completely offline.

No OpenAI API keys required.

---

# ✨ Features

✅ Upload PDF financial documents  
✅ AI-powered financial Q&A  
✅ Local Ollama inference (`llama3`)  
✅ Local embeddings (`nomic-embed-text`)  
✅ ChromaDB vector storage  
✅ React frontend UI  
✅ FastAPI backend  
✅ Fully offline architecture  
✅ PDF chunking + semantic retrieval  
✅ Source-aware AI responses  

---

# 🛠 Tech Stack

## Frontend

- React
- Vite
- JavaScript
- CSS

## Backend

- FastAPI
- Python 3.11
- LangChain
- ChromaDB
- FAISS
- PDFPlumber
- PyPDF

## AI / RAG

- Ollama
- llama3
- nomic-embed-text
- Retrieval-Augmented Generation (RAG)

---

# 📁 Project Structure

```bash
finance-rag-copilot/
│
├── backend/
│   ├── app/
│   ├── uploads/
│   ├── data/
│   │   └── chroma_db/
│   ├── tests/
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
├── README.md
└── start-all.sh
```

---

# ⚡ Getting Started

## Prerequisites

Install:

- Python 3.11
- Node.js
- Git
- Ollama

---

# 🔧 Installation

## 1. Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/finance-rag-copilot.git

cd finance-rag-copilot
```

---

## 2. Install Ollama

Download:

https://ollama.com/download

---

## 3. Pull Models

```bash
ollama pull llama3

ollama pull nomic-embed-text
```

---

# 🖥 Running The Project

## Backend

```bash
cd backend

python -m venv venv

# Windows
venv\Scripts\activate

pip install -r requirements.txt

uvicorn app.main:app --reload --port 8000
```

Backend runs on:

```bash
http://localhost:8000
```

Swagger docs:

```bash
http://localhost:8000/docs
```

---

## Frontend

Open a new terminal:

```bash
cd frontend

npm install

npm run dev
```

Frontend runs on:

```bash
http://localhost:5173
```

---

# 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend health status |
| POST | `/upload` | Upload financial PDF |
| POST | `/chat` | Ask questions |
| GET | `/documents` | List indexed documents |
| DELETE | `/documents/{id}` | Remove document |

---

# 💡 Usage

## Upload a PDF

Upload:
- bank statements
- financial reports
- transaction histories

---

## Ask Questions

Examples:

```text
Summarize this statement
```

```text
What are my largest expenses?
```

```text
How much did I spend on food?
```

```text
List all subscriptions
```

```text
What is my monthly spending?
```

---

# 🧠 RAG Pipeline

```text
PDF Upload
    ↓
Text Extraction
    ↓
Chunking
    ↓
Embeddings
    ↓
ChromaDB Vector Storage
    ↓
Semantic Retrieval
    ↓
Ollama Response Generation
```

---

# 🛣 Roadmap

- [ ] OCR support for scanned PDFs
- [ ] Better chat memory
- [ ] Expense categorization
- [ ] Spending charts/dashboard
- [ ] User authentication
- [ ] Docker deployment
- [ ] Multi-document conversations
- [ ] CSV/Excel support

---

# 📸 Screenshots

## Backend

FastAPI Swagger UI:

```text
http://localhost:8000/docs
```

## Frontend

Finance RAG chat interface:

```text
http://localhost:5173
```

---

# 🔒 License

MIT License

---

# 🙌 Acknowledgments

- Ollama
- LangChain
- FastAPI
- ChromaDB
- React
- Vite
- FAISS

---

<div align="center">

Made with ❤️ using local AI

</div>
