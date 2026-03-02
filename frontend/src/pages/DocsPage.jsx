import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { ArrowLeft } from 'lucide-react';

export default function DocsPage() {
  const navigate = useNavigate();
  const [content, setContent] = useState('');

  // We fetch the README.md from the public folder (or we can import it as raw string if configured)
  // For simplicity, we just hardcode the text or fetch it. Since it's in the repo, 
  // the easiest way in Vite is to import it using ?raw
  
  useEffect(() => {
    // Dynamically import the README.md file as a raw string
    import('../../README.md?raw')
      .then((res) => setContent(res.default))
      .catch((err) => {
        console.error('Failed to load README', err);
        setContent('# Error\nFailed to load documentation. Check console for details.');
      });
  }, []);

  return (
    <div className="landing-wrap" style={{ display: 'block', overflowY: 'auto' }}>
      <nav className="landing-nav" style={{ position: 'sticky', background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
        <div className="landing-logo" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
          <ArrowLeft size={20} />
          <span>Back to Home</span>
        </div>
      </nav>
      
      <main className="docs-container" style={{ maxWidth: '800px', margin: '40px auto', padding: '0 24px', paddingBottom: '80px' }}>
        <div className="markdown-body">
          {content ? (
            <ReactMarkdown 
              remarkPlugins={[remarkGfm]} 
              rehypePlugins={[rehypeRaw]}
            >
              {content}
            </ReactMarkdown>
          ) : (
            <div className="empty-state"><span className="spinner"></span></div>
          )}
        </div>
      </main>
    </div>
  );
}
