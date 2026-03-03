# MeuIPTV

A high-performance IPTV player built with Next.js and Supabase.

## Features

- **Media Streaming**: Support for Movies, Series, and Live TV.
- **IMDb Integration**: Fetches rich metadata and details for movies and series.
- **Infinite Scroll**: Seamless browsing experience through large catalogs.
- **High Performance**: Optimized to handle over 600,000 media entries.
- **Supabase Backend**: Robust and secure data management with multi-tenant support.
- **Modern UI**: Built with React and optimized for a premium user experience.

## Getting Started

### Prerequisites

- Node.js (Latest LTS recommended)
- Supabase Account
- IMDb API Key (optional for enhanced details)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/dubcom/MeuIPTV.git
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables (`.env.local`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   IMDB_API_KEY=your_imdb_api_key
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

## Development

- Frontend: Next.js (App Router)
- Styling: CSS Modules / Tailwind (depending on implementation)
- Database: PostgreSQL (via Supabase)
- Authentication: Supabase Auth

## License

MIT
