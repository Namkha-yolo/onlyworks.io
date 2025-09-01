/**
 * Public Assets Directory Structure
 * Place your actual asset files in these directories
 */

export const ASSETS_STRUCTURE = {
    // Logo files
    logos: {
      'logo.svg': 'Main OnlyWorks logo',
      'logo-dark.svg': 'Dark mode logo variant',
      'logo-light.svg': 'Light mode logo variant',
      'logo-icon.svg': 'Icon-only logo',
      'favicon.ico': 'Favicon',
      'favicon-16x16.png': 'Small favicon',
      'favicon-32x32.png': 'Medium favicon',
      'apple-touch-icon.png': 'Apple touch icon',
      'android-chrome-192x192.png': 'Android icon',
      'android-chrome-512x512.png': 'Large Android icon',
    },
  
    // Icons
    icons: {
      'productivity.svg': 'Productivity icon',
      'tracking.svg': 'Time tracking icon',
      'screenshot.svg': 'Screenshot icon',
      'report.svg': 'Report icon',
      'task.svg': 'Task icon',
      'goal.svg': 'Goal icon',
      'team.svg': 'Team icon',
      'settings.svg': 'Settings icon',
      'dashboard.svg': 'Dashboard icon',
      'analytics.svg': 'Analytics icon',
    },
  
    // Illustrations
    illustrations: {
      'hero-illustration.svg': 'Landing page hero illustration',
      'empty-state.svg': 'Empty state illustration',
      'error-404.svg': '404 error illustration',
      'error-500.svg': '500 error illustration',
      'success.svg': 'Success state illustration',
      'welcome.svg': 'Welcome illustration',
      'onboarding-1.svg': 'Onboarding step 1',
      'onboarding-2.svg': 'Onboarding step 2',
      'onboarding-3.svg': 'Onboarding step 3',
    },
  
    // Images
    images: {
      'og-image.png': 'Open Graph image',
      'twitter-card.png': 'Twitter card image',
      'dashboard-preview.png': 'Dashboard preview',
      'feature-tracking.png': 'Tracking feature image',
      'feature-analytics.png': 'Analytics feature image',
      'feature-reports.png': 'Reports feature image',
    },
  
    // Manifest files
    manifests: {
      'manifest.json': 'PWA manifest',
      'browserconfig.xml': 'Browser configuration',
      'robots.txt': 'Robots file',
      'sitemap.xml': 'Sitemap',
    },
  };
  
  // Create a placeholder SVG logo
  export const PLACEHOLDER_LOGO = `
  <svg width="200" height="50" viewBox="0 0 200 50" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
      </linearGradient>
    </defs>
    
    <!-- Icon -->
    <rect x="10" y="10" width="30" height="30" rx="8" fill="url(#gradient)"/>
    <path d="M25 18 L25 32 M18 25 L32 25" stroke="white" stroke-width="2" stroke-linecap="round"/>
    
    <!-- Text -->
    <text x="50" y="30" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#333">
      OnlyWorks
    </text>
  </svg>
  `;