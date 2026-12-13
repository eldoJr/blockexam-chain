# BlockExam Chain

**Secure Decentralized System for Blockchain-Based Exam Security**

BlockExam Chain is a revolutionary examination security system that prevents question paper leaks using blockchain technology and AI-powered question generation. This decentralized platform eliminates human involvement in question paper creation, implements time-locked access controls, and maintains immutable audit trails for complete transparency and accountability.

## 🚀 Core Features

### 🔐 Security & Anti-Leak Protection
- **AI Question Generation**: Automated question paper creation to eliminate insider threats
- **Cryptographic Hashing**: Question papers stored as immutable blockchain hashes
- **Time-Locked Access**: Papers unlock automatically only at exam time
- **Smart Contract Control**: Automated access permissions and distribution rules
- **Zero Human Intervention**: Reduces leak risks through complete automation

### 🔗 Blockchain Integration
- **Immutable Storage**: Tamper-proof question paper hashes on blockchain
- **Complete Lifecycle Tracking**: Full audit trail from creation to completion
- **Smart Contract Automation**: Enforces time-based and role-based access
- **Decentralized Architecture**: No single point of failure or compromise

### 🤖 AI-Powered Management
- **Intelligent Question Generation**: AI creates diverse, high-quality questions
- **Version Control**: Automated versioning and integrity checks
- **Content Encryption**: Military-grade encryption for all question papers
- **Pattern Recognition**: AI detects potential security anomalies

### 👥 Access Control
- **Multi-Factor Authentication**: Secure user verification
- **Role-Based Permissions**: Granular access control system
- **Real-Time Monitoring**: Live tracking of all system activities
- **Automated Alerts**: Instant notifications for security events

## 🏗️ System Architecture

```
blockexam-chain/
├── server/
│   ├── backend/           # Core API & blockchain services
│   │   ├── auth/         # User authentication module
│   │   ├── ai/           # AI question generation engine
│   │   ├── blockchain/   # Smart contracts & blockchain integration
│   │   ├── crypto/       # Encryption & hashing services
│   │   └── contracts/    # Smart contract definitions
│   ├── data/             # Secure database layer
│   └── web/              # React frontend application
├── smart-contracts/      # Blockchain smart contracts
├── ai-models/           # Question generation AI models
└── docs/                # Technical documentation
```

### 🔧 Core Modules

1. **User Authentication Module**
   - Secure user registration and authentication
   - Role-based access control (Admin, Examiner, Student)
   - Multi-factor authentication with OTP

2. **AI Question Paper Management**
   - Automated question generation using AI
   - Content encryption and secure storage
   - Version control and integrity verification

3. **Smart Contract Module**
   - Time-locked access controls
   - Automated permission management
   - Distribution rule enforcement

4. **Blockchain Storage Module**
   - Immutable hash storage
   - Complete audit trail logging
   - Tamper-proof record keeping

## 🛠️ Technology Stack

| Layer | What it uses |
| --- | --- |
| Frontend (`server/web`) | React 19, TypeScript, Vite, Tailwind with design tokens, Motion and GSAP |
| API (`server/backend`) | Node.js 24+ running TypeScript directly, Express 5, zod validation, SQLite (`node:sqlite`) |
| Cryptography | AES-256-GCM, Shamir secret sharing 3 of 5, SHA-256, HKDF, scrypt, Ed25519 (Node `crypto`) |
| Blockchain (`server/contracts`) | Solidity `ExamRegistry` (solc 0.8.39) and ethers v6; a built-in signed ledger offline, or any EVM network such as Polygon Amoy |
| Question generation | Any OpenAI-compatible model with structured output, or the offline parameterised generator |
| Auth | Password plus one-time code, HS256 session JWT in an HttpOnly SameSite=Strict cookie, server-side sessions, lockout |

## 🚀 Quick Start

Prerequisite: Node.js 24 or newer.

```bash
# 1. API
cd server/backend
npm install
npm run seed        # demo users and six sealed papers; one opens about a minute later
npm run dev         # http://localhost:4000/api

# 2. Web app, in a second terminal
cd server/web
npm install
npm run dev         # http://localhost:5173
```

Sign in as `registrar@blockexam.dev` with password `BlockExam-2026`. In demo mode the one-time code is shown on screen. Other roles and the full API are in [server/backend/API.md](server/backend/API.md).

**Five-minute demo**
1. Paper generation: create a paper and watch it seal live, step by step.
2. Custody: try to open a sealed paper. The time-lock refuses it, and Security alerts shows a critical alert.
3. Custody: open `CHEM-110`, which its time-lock released after seeding. The open is recorded on chain.
4. Audit log: verify any entry against its on-chain anchor.

### Scripts

```bash
# server/backend
npm run dev | start | seed | test | typecheck
# server/web
npm run dev | build | lint | preview
# server/contracts
npm run compile | node | deploy
```

## 🔐 Security Workflow

### Question Paper Lifecycle
1. **AI Generation**: AI creates unique question papers
2. **Encryption**: Papers encrypted with time-locked keys
3. **Blockchain Storage**: Cryptographic hashes stored on blockchain
4. **Smart Contract Deployment**: Access rules programmed into contracts
5. **Time-Lock Release**: Papers unlock automatically at exam time
6. **Audit Trail**: Complete lifecycle logged immutably

### Authentication Flow
1. **Multi-Factor Login**: Credentials + OTP verification
2. **Role Verification**: Smart contract validates user permissions
3. **Blockchain Authentication**: User identity verified on-chain
4. **Secure Access**: Time-bound access to authorized resources

## 📱 Application Modules

- **Authentication Portal** (`/login`) - Secure multi-factor login
- **AI Question Generator** (`/ai-generator`) - Automated question creation
- **Blockchain Dashboard** (`/dashboard`) - System overview and monitoring
- **Smart Contract Manager** (`/contracts`) - Access control management
- **Custody Tracking** (`/custody`) - Complete paper lifecycle tracking
- **Audit Panel** (`/audit`) - Immutable audit trail viewer
- **Security Alerts** (`/alerts`) - Real-time security notifications
- **System Health** (`/health`) - Blockchain network monitoring

## 🎨 UI Components

The application includes a comprehensive set of reusable UI components:

- **Layout Components**: Header, Footer, Sidebar
- **Form Components**: Input, Button, Dropdown
- **Display Components**: Card, Badge, Modal
- **Specialized Components**: 
  - AI integration components
  - Blockchain status indicators
  - Chart and analytics components
  - Feedback and notification systems

## 🔧 Configuration

### Environment Setup
Configure your environment variables for:
- Blockchain network endpoints
- Authentication services
- Database connections
- API endpoints

### Tailwind CSS
The project uses Tailwind CSS with custom color schemes optimized for institutional use:
- Dark theme with professional color palette
- Accessibility-compliant contrast ratios
- Responsive design patterns

## 🧪 Development

### Code Structure
```
src/
├── app/              # Application configuration
├── components/       # Reusable UI components
├── pages/           # Application pages/routes
├── services/        # API and external service integrations
├── store/           # State management
├── types/           # TypeScript type definitions
├── utils/           # Utility functions
└── workers/         # Web workers for background tasks
```

### Best Practices
- TypeScript for type safety
- Component-based architecture
- Responsive design principles
- Security-first development approach
- Comprehensive error handling

## 🔒 Advanced Security Features

### Anti-Leak Protection
- **Zero Human Access**: AI generates papers without human intervention
- **Time-Locked Encryption**: Papers inaccessible until exam time
- **Blockchain Immutability**: Tamper-proof storage and verification
- **Smart Contract Enforcement**: Automated access control

### Cryptographic Security
- **AES-256 Encryption**: Military-grade question paper encryption
- **SHA-256 Hashing**: Blockchain integrity verification
- **Digital Signatures**: Cryptographic proof of authenticity
- **Key Management**: Secure key generation and distribution

### Monitoring & Detection
- **Real-Time Surveillance**: Continuous security monitoring
- **Anomaly Detection**: AI-powered threat identification
- **Immutable Logging**: Complete audit trail on blockchain
- **Automated Alerts**: Instant security breach notifications

## 📊 Monitoring & Analytics

- Real-time system health monitoring
- Blockchain network status tracking
- User activity analytics
- Performance metrics dashboard
- Automated alert systems

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is proprietary software developed for educational institutions. All rights reserved.

## 🆘 Support

For technical support and inquiries:
- **Institution**: Contact your system administrator
- **Technical Issues**: Submit through the internal support portal
- **Security Concerns**: Report immediately to the security team

## 🔄 Development Roadmap

### Phase 1: Core Security (Current)
- ✅ Blockchain integration foundation
- ✅ Basic smart contract framework
- 🔄 AI question generation engine
- 🔄 Time-locked encryption system

### Phase 2: Advanced Features
- 📋 Multi-chain support
- 📋 Advanced AI models
- 📋 Mobile application
- 📋 Integration APIs

### Phase 3: Enterprise Scale
- 📋 Multi-institutional support
- 📋 Advanced analytics
- 📋 Compliance reporting
- 📋 Performance optimization

---

**© 2024 TechMoz. All rights reserved.**  
*Secured by blockchain technology*

> **Note**: This is an institutional system. Unauthorized access is prohibited and monitored.