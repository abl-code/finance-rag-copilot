#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "╔══════════════════════════════════════════════════╗"
echo "║       Finance RAG Copilot — Full Stack Start      ║"
echo "╚══════════════════════════════════════════════════╝"

if ! curl -sf http://localhost:11434/api/tags > /dev/null 2>&1; then
  echo "⚠  Ollama is NOT running."
  echo "   Start it with:  ollama serve"
  echo "   Then pull models:"
  echo "     ollama pull llama3"
  echo "     ollama pull nomic-embed-text"
  echo ""
  read -p "Continue anyway? [y/N] " yn
  [[ "$yn" =~ ^[Yy]$ ]] || exit 1
fi

echo "Starting backend…"
cd "$ROOT_DIR/backend"
bash start.sh &
BACKEND_PID=$!

sleep 3

echo "Starting frontend…"
cd "$ROOT_DIR/frontend"
bash start.sh &
FRONTEND_PID=$!

echo ""
echo "════════════════════════════════════════"
echo "  Backend  → http://localhost:8000"
echo "  Frontend → http://localhost:5173"
echo "  API Docs → http://localhost:8000/docs"
echo "════════════════════════════════════════"
echo "Press Ctrl+C to stop everything."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM
wait