#!/bin/bash

echo "🚀 Starting ICU Booking System Deployment..."

# 1. Install dependencies
echo "📦 Installing dependencies..."
npm install

# 2. Build for production
echo "🔨 Building for production..."
npm run build

# 3. Check if build was successful
if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    
    # 4. Deploy to Firebase Hosting (if configured)
    if command -v firebase &> /dev/null; then
        echo "🔥 Deploying to Firebase Hosting..."
        firebase deploy --only hosting
    else
        echo "⚠️  Firebase CLI not found. Please install it first:"
        echo "   npm install -g firebase-tools"
        echo "   firebase login"
        echo "   firebase init hosting"
    fi
    
    # 5. Alternative: Deploy to Netlify (if configured)
    if [ -f "netlify.toml" ]; then
        echo "🌐 Deploying to Netlify..."
        netlify deploy --prod --dir=build
    fi
    
    echo "🎉 Deployment completed!"
else
    echo "❌ Build failed! Please check the errors above."
    exit 1
fi
