# WallAI - AI Wallpaper Studio Documentation

WallAI is a high-end AI-powered wallpaper generation platform that leverages Google's Gemini Nano Banana models to create stunning visuals for any device.

## Core Functions

### 1. Public Explorer (Feed)
- **Operation**: Click "Feed" in the navigation bar.
- **Functionality**: Displays a real-time feed of wallpapers created by the community.
- **Interactions**:
    - **Like**: Click the heart icon to appreciate a creator's work.
    - **Download**: Click the download icon to save the high-resolution image to your device.
    - **View Profile**: Click on a creator's name to see their public portfolio.

### 2. Create Studio (Generator)
- **Operation**: Click "Create" in the navigation bar.
- **Functionality**: The heart of the app where you generate custom wallpapers.
- **Steps**:
    1. **Input Prompt**: Type a simple description of what you want.
    2. **Enhance Prompt**: Click the "Zap" button. The AI Chat Enhancer (Gemini 3 Flash) will rewrite your prompt into a professional, descriptive version optimized for image generation.
    3. **Select Device**: Choose your target device (iPhone, Android, PC, etc.). This automatically sets the correct aspect ratio.
    4. **Privacy Toggle**: Choose whether to share your creation with the world or keep it private.
    5. **Generate**: Click "Generate". This consumes 4 credits and uses Gemini Nano Banana to produce the image.

### 3. Credit System
- **Free Tier**: Starts with 50 credits.
- **Consumption**: Each generation costs 4 credits (includes AI enhancement and high-res output).
- **Top-up**: Credits are replenished via subscription tiers.

### 4. Subscription & Payments
- **Operation**: Click "Pricing" in the navigation bar.
- **Tiers**:
    - **Explorer ($0)**: 50 credits, standard features.
    - **Creator ($2)**: 200 monthly credits, private mode enabled.
    - **Studio Pro ($5)**: 500 monthly credits, priority generation, 4K upscaling.
- **Payment**: Integrated with a verified PayPal checkout flow (simulated for this demo).

### 5. Profile Management
- **Operation**: Click the user icon in the top right.
- **Functionality**: View your subscription status, remaining credits, and creation history.

## Device Support
WallAI supports custom aspect ratios for:
- **iPhone/Android**: 9:16
- **PC/Laptop/TV**: 16:9
- **Tablet**: 4:3
- **Smart Watch**: 1:1

## Technical Implementation
- **Frontend**: React 19 with Tailwind CSS 4.
- **AI**: Gemini 2.5 Flash Image (Nano Banana) for generation, Gemini 3 Flash for prompt enhancement.
- **Backend**: Node.js Express server with SQLite (better-sqlite3) for persistence.
- **Animations**: Motion (framer-motion) for smooth UI transitions.
