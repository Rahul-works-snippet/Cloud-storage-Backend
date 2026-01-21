# CloudDrive Backend API

A robust Node.js/Express backend API for a cloud file storage service with user authentication, file management, sharing, and search capabilities.

## 🚀 Features

- **User Authentication**: JWT-based authentication with refresh tokens
- **File Management**: Upload, download, organize files in folders
- **File Sharing**: Share files/folders with other users or via public links
- **Search**: Full-text search across files and folders
- **Activity Tracking**: Track user activities and file operations
- **Starred Items**: Mark files/folders as favorites
- **Soft Delete**: Trash/restore functionality
- **Rate Limiting**: Built-in API rate limiting for security
- **CORS Support**: Cross-origin resource sharing configured
- **Error Handling**: Comprehensive error handling with proper HTTP status codes

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL (Supabase)
- **Authentication**: JWT (jsonwebtoken)
- **File Storage**: Supabase Storage
- **Validation**: Zod
- **Logging**: Winston
- **Security**: Helmet.js, bcryptjs, CORS, Rate limiting

## 📋 Prerequisites

- Node.js 18+
- npm or yarn
- PostgreSQL database or Supabase account
- Environment variables configured (.env file)

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file:
   ```env
   PORT=3001
   NODE_ENV=development
   DATABASE_URL=postgresql://user:password@host:5432/dbname
   JWT_SECRET=your-secret-key
   JWT_REFRESH_SECRET=your-refresh-secret
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-key
   CORS_ORIGIN=http://localhost:3000,http://localhost:4028
   ```

4. **Run database migrations**
   ```bash
   npm run migrate
   ```

3. Create `.env` file (copy from `.env.example`):
   ```bash
   cp .env.example .env
   ```

4. Update environment variables in `.env`

5. Run database migrations:
   ```bash
   npm run migrate
   ```

6. Start the server:
   ```bash
   npm run dev
   ```

Server will be running at `http://localhost:8080`

## API Documentation

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh access token

### Folders

- `POST /api/folders` - Create folder
- `GET /api/folders/root` - Get root folders
- `GET /api/folders/:id` - Get folder contents
- `PATCH /api/folders/:id` - Update folder
- `DELETE /api/folders/:id` - Delete folder
- `GET /api/folders/:id/breadcrumb` - Get folder breadcrumb

### Files

- `POST /api/files/init` - Initiate file upload
- `POST /api/files/complete` - Complete file upload
- `GET /api/files/:id` - Get file details
- `GET /api/files/:id/versions` - Get file versions
- `PATCH /api/files/:id` - Update file
- `DELETE /api/files/:id` - Delete file
- `POST /api/files/:id/restore` - Restore deleted file
- `GET /api/files/trash` - Get trash contents

### Shares

- `POST /api/shares` - Grant share access
- `GET /api/shares/:resourceType/:resourceId` - Get shares
- `DELETE /api/shares/:shareId` - Revoke share
- `POST /api/shares/links` - Create public link
- `GET /api/shares/links/:token` - Resolve public link
- `DELETE /api/shares/links/:linkShareId` - Delete public link

### Search & Favorites

- `GET /api/search` - Search files/folders
- `GET /api/search/recent` - Get recent items
- `POST /api/search/stars` - Add favorite
- `DELETE /api/search/stars` - Remove favorite
- `GET /api/search/stars` - Get favorites

## Development

- `npm run dev` - Start in development mode
- `npm run build` - Build for production
- `npm run start` - Run production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix linting issues
- `npm run format` - Format code with Prettier
- `npm run type-check` - Check TypeScript types

## Project Structure

```
src/
├── controllers/     # Request handlers
├── services/       # Business logic
├── routes/         # API routes
├── middleware/     # Express middleware
├── validators/     # Input validation schemas
├── utils/          # Utility functions
├── lib/            # Library setup (DB connection)
└── index.ts        # Application entry point

migrations/         # Database migrations
```

## Security

- JWT-based authentication with httpOnly cookies
- Rate limiting on API endpoints
- Input validation with Zod
- SQL injection prevention through parameterized queries
- CORS protection
- Helmet.js security headers

## Database

PostgreSQL schema with tables for:
- users
- folders
- files
- file_versions
- shares
- link_shares
- stars
- activities
- refresh_tokens

## Error Handling

All endpoints return errors in this format:
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message"
  }
}
```

## License

MIT
