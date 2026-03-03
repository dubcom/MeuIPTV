const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '../out');
const indexPath = path.join(outDir, 'index.html');

if (!fs.existsSync(indexPath)) {
    console.error('Error: out/index.html not found. Run "next build" first.');
    process.exit(1);
}

console.log('Preparing out/index.html for Tizen...');

let html = fs.readFileSync(indexPath, 'utf8');

// List of scripts to inject
const tizenScripts = `
  <!-- Tizen specific scripts -->
  <script src="$WEBAPIS/webapis/webapis.js"></script>
  <script type="text/javascript">
    window.appMode = 'tizen';
    console.log('Tizen WebAPIs loaded');
    
    // Add event listener for remote control back button
    document.addEventListener('tizenhwkey', function(e) {
      if (e.keyName === 'back') {
        try {
          if (window.history.length > 1) {
            window.history.back();
          } else {
            tizen.application.getCurrentApplication().exit();
          }
        } catch (error) {
          tizen.application.getCurrentApplication().exit();
        }
      }
    });
  </script>
`;

// Inject before </head> or <body>
if (html.includes('</head>')) {
    html = html.replace('</head>', `${tizenScripts}\n</head>`);
} else {
    html = `${tizenScripts}\n${html}`;
}

fs.writeFileSync(indexPath, html);
console.log('Successfully prepared out/index.html for Tizen.');

// Check for config.xml and logo.png (they should be there from public/)
const configPath = path.join(outDir, 'config.xml');
const logoPath = path.join(outDir, 'logo.png');

if (!fs.existsSync(configPath)) {
    console.warn('Warning: out/config.xml missing! Ensure it is in the public/ folder.');
}
if (!fs.existsSync(logoPath)) {
    console.warn('Warning: out/logo.png missing! Ensure it is in the public/ folder.');
}
