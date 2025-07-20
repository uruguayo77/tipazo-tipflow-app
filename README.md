# RADAR - Safety Alert Zone App 🚨

<div align="center">
  <img src="https://i.ibb.co/Cs02JMtj/A-20250622-231910-0000.png" alt="RADAR Logo" width="120" height="120">
  
  **A Community-Driven Safety Platform for Real-Time Incident Reporting and Alerts**
  
  [![Version](https://img.shields.io/badge/version-1.0.2-blue.svg)](https://github.com/uruguayo77/safety-alert-zone)
  [![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
  [![React](https://img.shields.io/badge/React-18.0+-61DAFB.svg)](https://reactjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6.svg)](https://www.typescriptlang.org/)
</div>

---

## 📱 About RADAR

RADAR is a comprehensive safety alert application designed to keep communities informed and secure through real-time incident reporting, interactive mapping, and community engagement features. Built with modern web technologies and optimized for both web and mobile platforms.

### 🌟 Key Features

- **🗺️ Interactive Safety Map** - Real-time incident visualization with Mapbox integration
- **📢 Community Reporting** - Anonymous and authenticated incident reporting system
- **💬 Community Chat** - Threaded discussions and real-time messaging
- **🏆 Gamification System** - XP points, badges, and user levels to encourage participation
- **👥 User Management** - Comprehensive admin panel with role-based permissions
- **🔔 Smart Notifications** - Intelligent alert system based on location and preferences
- **🌐 Multi-language Support** - English, Spanish, and Russian localization
- **📱 Mobile-First Design** - PWA-ready with native mobile app support via Capacitor

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18.0 or higher)
- **npm** or **yarn**
- **Git**
- **Android Studio** (for mobile builds)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/uruguayo77/safety-alert-zone.git
   cd safety-alert-zone
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   - Copy `.env.example` to `.env.local`
   - Configure your Supabase credentials
   - Add Mapbox API key

4. **Start development server**
   ```bash
npm run dev
```

5. **Access the application**
   - Web: `http://localhost:8080` or `http://localhost:8081`
   - The app will automatically open in your default browser

---

## 🏗️ Tech Stack

### Frontend
- **React 18** - Modern UI library with hooks and concurrent features
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Smooth animations and transitions
- **Shadcn/ui** - Modern component library

### Backend & Database
- **Supabase** - Backend-as-a-Service with PostgreSQL
- **Row Level Security (RLS)** - Database-level security policies
- **Real-time subscriptions** - Live data updates

### Mapping & Location
- **Mapbox GL JS** - Interactive maps and geolocation
- **Capacitor Geolocation** - Native GPS access

### Mobile Development
- **Capacitor** - Cross-platform native runtime
- **Android Studio** - Android app development and building

---

## 📂 Project Structure

```
safety-alert-zone/
├── src/
│   ├── components/          # React components
│   │   ├── ui/             # Reusable UI components
│   │   ├── MainScreen.tsx   # Main map interface
│   │   ├── ReportScreen.tsx # Incident reporting
│   │   ├── CommunityScreen.tsx # Community features
│   │   ├── ProfileScreen.tsx # User profile & badges
│   │   └── AdminPanel.tsx   # Administrative interface
│   ├── contexts/           # React contexts
│   ├── hooks/              # Custom React hooks
│   ├── services/           # Business logic services
│   ├── integrations/       # External API integrations
│   ├── utils/              # Utility functions
│   └── types/              # TypeScript type definitions
├── android/                # Android native project
├── supabase/              # Database migrations & config
├── public/                # Static assets
└── docs/                  # Documentation
```

---

## 🎮 Features Deep Dive

### 🗺️ Interactive Map System
- **Real-time Markers** - Live incident visualization with color-coded severity
- **Cluster Management** - Intelligent marker grouping for better performance
- **Custom Markers** - Distinctive icons for different incident types
- **Location Services** - GPS integration with fallback options

### 📊 Incident Management
- **Multi-type Reporting** - Support for various incident categories
- **Photo Upload** - Image attachments with compression and storage
- **Geolocation Tagging** - Automatic location detection and manual selection
- **Severity Levels** - Categorized incident importance

### 👥 Community Features
- **Threaded Discussions** - Organized conversation threads
- **Real-time Chat** - Live messaging with typing indicators
- **Anonymous Posting** - Privacy-focused reporting options
- **User Roles** - Admin, moderator, and user permission levels

### 🏆 Gamification System
- **XP Points** - Reward system for community participation
- **Achievement Badges** - 15+ unique badges with rarity levels
- **User Levels** - Progressive advancement based on activity
- **Interactive Badges** - Clickable badges with detailed information

### 🔐 Security & Privacy
- **Row Level Security** - Database-level access control
- **User Authentication** - Secure login with Supabase Auth
- **Anonymous Reporting** - Privacy-protected incident submission
- **Data Encryption** - Secure data transmission and storage

---

## 📱 Mobile App

### Building Android APK

1. **Prepare Android environment**
   ```bash
   # Set environment variables
   set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
   set ANDROID_HOME=C:\Users\%USERNAME%\AppData\Local\Android\Sdk
   ```

2. **Build the web app**
   ```bash
   npm run build
   ```

3. **Sync with Capacitor**
   ```bash
   npx cap sync android
   ```

4. **Build APK**
   ```bash
   cd android
   ./gradlew assembleRelease
   ```

5. **Find your APK**
   - Location: `android/app/build/outputs/apk/release/`
   - Filename: `RADAR-v1.0.2_[date]_[time].apk`

---

## 🌐 Localization

RADAR supports multiple languages with comprehensive translation coverage:

- **English** - Primary language
- **Spanish** - Full translation
- **Russian** - Partial implementation

### Adding New Languages

1. Update `src/contexts/LanguageContext.tsx`
2. Add translation keys for all UI elements
3. Test with language toggle component

---

## 🛠️ Development

### Available Scripts

```bash
# Development
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build

# Mobile Development
npm run android      # Open Android Studio
npm run cap:sync     # Sync web assets to native platforms

# Code Quality
npm run lint         # Run ESLint
npm run type-check   # TypeScript type checking
```

### Code Style

- **TypeScript** for type safety
- **ESLint** for code linting
- **Prettier** for code formatting
- **Conventional Commits** for commit messages

---

## 🗄️ Database Schema

### Core Tables
- **`incidents`** - Incident reports and details
- **`profiles`** - User profiles and preferences
- **`community_reports`** - Community-generated content
- **`community_threads`** - Discussion threads
- **`thread_messages`** - Chat messages
- **`user_badges`** - Achievement tracking
- **`wanted_persons`** - Missing person reports

### Security Policies
- Row Level Security (RLS) enabled on all tables
- User-based access control
- Admin override capabilities

---

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **Mapbox** for mapping services
- **Supabase** for backend infrastructure
- **Shadcn/ui** for component library
- **Lucide** for icon library
- **Community Contributors** for feedback and testing

---

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/uruguayo77/safety-alert-zone/issues)
- **Discussions**: [GitHub Discussions](https://github.com/uruguayo77/safety-alert-zone/discussions)
- **Email**: [Contact Support](mailto:support@radar-app.com)

---

## 🔄 Changelog

### Version 1.0.2 (Latest)
- ✅ Updated application logo across all components
- ✅ Removed animations from SplashScreen for better performance
- ✅ Enhanced badge system with interactive details
- ✅ Improved translation coverage
- ✅ Fixed map marker management issues
- ✅ Added progress bar enhancements with gradient styling

### Version 1.0.1
- ✅ Comprehensive gamification system
- ✅ Advanced admin panel
- ✅ Community chat and threading
- ✅ Multi-language support
- ✅ Mobile app optimization

### Version 1.0.0
- ✅ Initial release
- ✅ Core mapping functionality
- ✅ Basic incident reporting
- ✅ User authentication system

---

<div align="center">
  <p><strong>Built with ❤️ by the RADAR Team</strong></p>
  <p>Making communities safer, one report at a time.</p>
</div>
