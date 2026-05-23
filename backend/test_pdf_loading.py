from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter

PDF_PATH = "uploads/sample.pdf"

# Load PDF
loader = PyPDFLoader(PDF_PATH)
docs = loader.load()

print(f"\nLoaded {len(docs)} pages\n")

# Preview extracted text
print("===== FIRST PAGE PREVIEW =====")
print(docs[0].page_content[:1000])

# Split into chunks
splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200
)

chunks = splitter.split_documents(docs)

print(f"\nTotal chunks created: {len(chunks)}\n")

# Preview chunk
print("===== FIRST CHUNK =====")
print(chunks[0].page_content)