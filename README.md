# AI Database Chatbot

A Next.js chatbot application that uses LLM-powered natural language to SQL query generation with LangChain and Ollama.

## Features

- 🤖 **Natural Language to SQL**: Ask questions in plain English, get SQL queries
- 🔧 **LLM Integration**: Powered by Ollama with support for qwen3:8b and gemma3 models
- 🛠️ **LangChain Tools**: Uses LangChain's tool calling for structured query generation
- 💾 **MySQL Database**: Execute queries and display results in real-time
- ✅ **Type-Safe**: Full TypeScript implementation with comprehensive testing
- 🎨 **Modern UI**: Beautiful gradient chat interface with syntax highlighting

## Prerequisites

1. **Node.js** (v18 or higher)
2. **Ollama** installed and running
3. **MySQL** database server

### Install Ollama Models

```bash
ollama pull qwen3:8b
ollama pull gemma3
```

Make sure Ollama is running:

```bash
ollama serve
```

## Database Setup

### 1. Create Environment File

Create a `.env.local` file in the project root:

```bash
# MySQL Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=your_database_name
DB_USER=your_username
DB_PASSWORD=your_password

# Optional
DB_CONNECTION_LIMIT=10
DB_SSL=false
```

### 2. Prepare Your Database

Ensure your MySQL database is running and accessible with the credentials provided in `.env.local`.

Example database setup:

```sql
CREATE DATABASE chatbot_demo;
USE chatbot_demo;

CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100),
  email VARCHAR(100),
  age INT,
  country VARCHAR(50)
);

INSERT INTO users (name, email, age, country) VALUES
  ('Alice', 'alice@example.com', 28, 'USA'),
  ('Bob', 'bob@example.com', 35, 'UK'),
  ('Charlie', 'charlie@example.com', 42, 'India');
```

## Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### Example Queries

Try asking the chatbot:

- "Show me all users from the users table"
- "Get users older than 30"
- "Find users from India"
- "Show me the top 5 users ordered by age"

The chatbot will:

1. Generate an Intermediate Representation (IR) of your query
2. Convert the IR to safe SQL
3. Execute the query against your database
4. Display the results in a formatted table

### Query Generation Flow

```
User Input → LLM (Ollama) → IR Format → SQL Generator → MySQL → Results Display
```

## Project Structure

```
chatbot/
├── app/
│   ├── api/chat/route.ts          # Chat API endpoint
│   ├── components/
│   │   └── ChatInterface.tsx      # React chat UI
│   └── page.tsx                   # Main page
├── lib/
│   ├── config/
│   │   ├── llm.config.ts          # Ollama configuration
│   │   └── db.config.ts           # Database configuration
│   ├── services/
│   │   ├── llm.service.ts         # LLM service
│   │   └── db.service.ts          # Database service
│   ├── tools/
│   │   └── query-tool.ts          # LangChain query tool
│   ├── utils/
│   │   └── queryGenerator.ts      # IR to SQL converter
│   └── types/
│       └── query.types.ts         # TypeScript interfaces
└── package.json
```

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Security

- **SELECT-only queries**: Only SELECT statements are executed for safety
- **SQL injection protection**: Uses parameterized queries via mysql2
- **Connection pooling**: Efficient database connection management
- **Environment variables**: Sensitive credentials stored in `.env.local` (gitignored)

## Technologies

- **Next.js 16** - React framework
- **TypeScript** - Type safety
- **LangChain** - LLM orchestration
- **Ollama** - Local LLM runtime
- **mysql2** - MySQL client
- **Tailwind CSS** - Styling
- **Jest** - Testing

## Troubleshooting

### Database Connection Issues

If you see "Database not connected" errors:

1. Verify MySQL is running
2. Check `.env.local` credentials are correct
3. Ensure database exists and is accessible
4. Check MySQL user has appropriate permissions

### Ollama Connection Issues

If you see "Failed to connect to Ollama" errors:

1. Ensure Ollama is running: `ollama serve`
2. Verify models are installed: `ollama list`
3. Check Ollama is accessible at `http://localhost:11434`

## License

MIT
