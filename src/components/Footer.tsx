import { Instagram, Linkedin, Mail, LocateIcon } from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const socialLinks = [
    {
      icon: Instagram,
      href: 'https://www.instagram.com/projectdronaid?avpt=dzRmbHM0bW02aWpx',
      label: 'Instagram',
    },
    {
      icon: Linkedin,
      href: 'https://www.linkedin.com/company/dronaid/',
      label: 'LinkedIn',
    },
    {
      icon: LocateIcon,
      href: 'https://maps.app.goo.gl/3airczvSRFsiEewx5',
      label: 'Location',
    },
    {
      icon: Mail,
      href: 'mailto:dronaid.mit@gmail.com',
      label: 'Email',
    },
  ];

  return (
    <footer className="bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="flex flex-col items-center space-y-3">
          
          {/* Social Links */}
          <div className="flex space-x-5">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                className="text-white hover:text-brand-cyan transition-colors"
              >
                <social.icon size={20} />
              </a>
            ))}
          </div>

          {/* Copyright */}
          <p className="text-white text-xs tracking-wide">
            © {currentYear} Dronaid · One Flight Saves Lives
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
