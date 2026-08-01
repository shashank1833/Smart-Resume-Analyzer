import { Link } from 'react-router-dom';

export const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-bark-800 text-cream-400/60">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-cream-100/10 rounded-lg flex items-center justify-center">
                <span className="text-cream-100 font-semibold text-sm">R</span>
              </div>
              <span className="font-sans font-semibold text-cream-100 text-lg tracking-tight">ResumeAI</span>
            </div>
            <p className="text-sm leading-relaxed text-cream-400/40">
              AI-powered resume intelligence for the modern professional.
            </p>
          </div>

          {[
            { title: 'Product', links: ['Features', 'Pricing', 'API', 'Changelog'] },
            { title: 'Resources', links: ['Documentation', 'Blog', 'Support', 'FAQ'] },
            { title: 'Company', links: ['About', 'Privacy', 'Terms', 'Contact'] },
          ].map((col) => (
            <div key={col.title}>
              <h4 className="text-cream-100 font-medium text-sm mb-4">{col.title}</h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-cream-400/40 hover:text-cream-100 transition-colors duration-200">{link}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-cream-100/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-cream-400/30">&copy; {year} ResumeAI. All rights reserved.</p>
          <Link to="/auth" className="text-xs text-cream-400/40 hover:text-cream-100 transition-colors">
            Sign in &rarr;
          </Link>
        </div>
      </div>
    </footer>
  );
};
