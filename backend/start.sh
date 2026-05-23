#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "────────────────────────────────────────"
echo "  Finance RAG Copilot — Backend"
echo "────────────────────────────────────────"

if [ ! -d "venv" ]; then
  echo "Creating virtual environment…"
  python3 -m venv venv
fi

source venv/bin/activate

echo "Installing dependencies…"
pip install -q --upgrade pip
pip install -q -r requirements.txt

if [ ! -f ".env" ]; then
  echo "Creating .env from .env.example…"
  cp .env.example .env
fi

mkdir -p uploads data/chroma_db

echo ""
echo "Starting server at http://localhost:8000"
echo "Swagger docs:   http://localhost:8000/docs"
echo ""

uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload