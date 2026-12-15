import { AuthGate } from '@/components/AuthGate'
import './globals.css'

export const metadata = { title: 'EquityLens — Intelligent Stock & ETF Analytics Platform', description: 'See Beyond the Numbers.' }

const themeScript = `
(function(){try{
  var saved=localStorage.getItem('equitylens-theme');
  var valid=['midnight','professional','exchange','bloomberg','ocean','system'];
  var theme=saved&&valid.indexOf(saved)>=0?saved:'midnight';
  document.documentElement.dataset.theme=theme;
  if(theme==='system')document.documentElement.dataset.themeResolved=matchMedia('(prefers-color-scheme: light)').matches?'professional':'midnight';
}catch(e){document.documentElement.dataset.theme='midnight';}})();
`

export default function RootLayout({children}:{children:React.ReactNode}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  )
}
