# Overview

Kashiwada-San is a modular WhatsApp bot built with JavaScript that uses the Baileys library for WhatsApp multidevice connectivity. The bot features a plugin-based architecture inspired by the anime character Kashiwada-san from "Kao ni Denai Kashiwada-san to Kao ni Deru Onna no Ko no Hanashi." It provides a flexible foundation for creating WhatsApp automation with support for both CommonJS and ES modules.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Framework
- **Runtime**: Node.js (minimum version 20 required)
- **Main Library**: Baileys (@adiwajshing/baileys) for WhatsApp Web API integration
- **Module System**: Supports both CommonJS and ES modules for maximum compatibility
- **Process Management**: Cluster-based process spawning with auto-restart functionality

## Plugin Architecture
- **Plugin System**: Modular plugin loader with hot-reload capabilities using Chokidar file watcher
- **Plugin Structure**: Each plugin is a self-contained module with command handlers, help text, and tags
- **Plugin Management**: Dynamic loading/unloading of plugins with error isolation
- **Command Processing**: Flexible command routing with prefix support and alias system

## Database Layer
- **Primary Storage**: LowDB with JSON file adapter for lightweight data persistence
- **Database Structure**: Organized into users, chats, settings, stats, and other collections
- **Contact Management**: Automated LID/JID (Local ID/Jabber ID) saving system for contact tracking
- **Data Adapters**: Support for multiple storage backends including MongoDB and cloud databases

## Message Handling
- **Handler Pipeline**: Multi-stage message processing with before/after hooks
- **Message Types**: Support for text, media, stickers, interactive messages, and buttons
- **Response System**: Alias message system for complex interactive responses
- **Auto-Save**: Automatic contact information persistence with owner notifications

## Media Processing
- **Image/Video**: WebP sticker creation, image manipulation with Jimp
- **Audio**: PTT (Push-to-Talk) audio conversion using FFmpeg
- **File Handling**: Multiple upload services integration (Telegraph, file.io, etc.)
- **Format Support**: Comprehensive media format conversion capabilities

## Group Management
- **Admin Features**: Group settings management, participant control
- **Anti-spam**: Tag status filtering, blacklist system
- **Permissions**: Role-based access control for commands

## Owner Controls
- **Code Execution**: JavaScript eval and system command execution for development
- **Plugin Management**: Runtime plugin manipulation (add, remove, modify)
- **Bot Configuration**: Dynamic settings adjustment and profile management
- **Debugging**: Comprehensive logging and error reporting system

# External Dependencies

## Core WhatsApp Integration
- **@adiwajshing/baileys**: WhatsApp Web multidevice API client
- **@hapi/boom**: HTTP error handling for connection management

## Media Processing
- **ffmpeg-static**: Video/audio processing and conversion
- **canvas**: Image manipulation and generation
- **jimp**: Additional image processing capabilities
- **fluent-ffmpeg**: FFmpeg wrapper for media operations

## Web Scraping & APIs
- **axios**: HTTP client for API requests
- **cheerio**: Server-side HTML parsing for web scraping
- **node-fetch**: Alternative HTTP client for specific use cases
- **jsdom**: DOM manipulation for web content processing

## Database & Storage
- **lowdb**: Lightweight JSON database
- **mongoose**: MongoDB object modeling (optional)
- **fs-extra**: Extended file system operations

## Utility Libraries
- **lodash**: Utility functions for data manipulation
- **moment-timezone**: Date/time handling with timezone support
- **chalk**: Terminal styling for enhanced logging
- **yargs**: Command-line argument parsing
- **syntax-error**: JavaScript syntax validation

## Development Tools
- **chokidar**: File system watching for hot-reload
- **js-beautify**: Code formatting and beautification
- **pino**: High-performance logging framework

## Deployment Support
- **Heroku**: Pre-configured for Heroku deployment with buildpacks for FFmpeg, ImageMagick, and WebP binaries