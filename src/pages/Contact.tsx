import { Instagram, Linkedin, Mail, MapPin, Phone, Send } from "lucide-react";
import { useState, FormEvent, useEffect } from "react";
import emailjs from "@emailjs/browser";
import InteractiveGrid from "../components/InteractiveGrid";
import { INSTAGRAM_URL } from "../config/recruitments";

const Contact = () => {
  useEffect(() => {
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
    if (publicKey) {
      emailjs.init(publicKey);
    }
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "", // silent honeypot field for bots
  });

  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");

    // Silently reject bot submissions that fill the hidden honeypot field
    if (formData.website.trim() !== "") {
      setSubmitted(true);
      return;
    }

    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;

    if (!publicKey || !serviceId || !templateId) {
      setError(
        "Contact form is temporarily unavailable. Please email us directly at dronaid.mit@gmail.com."
      );
      return;
    }

    setSending(true);

    const templateParams = {
      to_email:
        import.meta.env.VITE_CONTACT_RECEIVER_EMAIL || "dronaid.mit@gmail.com",
      name: formData.name,
      email: formData.email,
      subject: formData.subject,
      time: new Date().toLocaleString(),
      message: formData.message,
    };

    emailjs
      .send(serviceId, templateId, templateParams)
      .then(() => {
        setSubmitted(true);
        setFormData({ name: "", email: "", subject: "", message: "", website: "" });
        setTimeout(() => setSubmitted(false), 4000);
      })
      .catch((err) => {
        console.error("EmailJS error:", err);
        setError("Failed to send message. Please try again.");
      })
      .finally(() => {
        setSending(false);
      });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const leadershipContacts = [
    {
      name: "Hursh Ramachandra Pai",
      role: "Team Manager",
      phone: "+91 91106 67223",
      link: "tel:+919110667223",
    },
    {
      name: "Kevin Siby",
      role: "Technical Head",
      phone: "+91 81368 92580",
      link: "tel:+918136892580",
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white pt-12 overflow-x-clip">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-[#084c73] via-[#072b47] to-black py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-5xl font-light tracking-tight text-white mb-4">
              Get in Touch
            </h1>
            <p className="text-brand-light/80 text-base sm:text-lg max-w-2xl leading-relaxed">
              Have questions, sponsorship inquiries, or want to collaborate?
              We’d love to hear from you.
            </p>
          </div>
        </section>

      {/* Main Content with smooth fading InteractiveGrid (matches Drones page) */}
      <div className="relative bg-black">
        <InteractiveGrid />
        <div className="relative z-10">
        {/* Main Content */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 pb-20 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Contact Form */}
            <div className="lg:col-span-7 border border-brand-surface bg-brand-charcoal/90 p-6 sm:p-8 md:p-10">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-brand-muted mb-2">
                Direct Inquiry
              </p>
              <h2 className="text-xl sm:text-2xl font-semibold uppercase tracking-widest text-brand-cyan mb-8">
                Send a Message
              </h2>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Hidden honeypot for spam bots */}
                <input
                  type="text"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-mono uppercase tracking-wider text-brand-light/80 mb-2"
                    >
                      Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-black border border-brand-surface text-white text-sm placeholder:text-brand-muted/60 focus:outline-none focus:border-brand-cyan transition-colors"
                      placeholder="Your name"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-mono uppercase tracking-wider text-brand-light/80 mb-2"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-black border border-brand-surface text-white text-sm placeholder:text-brand-muted/60 focus:outline-none focus:border-brand-cyan transition-colors"
                      placeholder="your.email@example.com"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-mono uppercase tracking-wider text-brand-light/80 mb-2"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-black border border-brand-surface text-white text-sm placeholder:text-brand-muted/60 focus:outline-none focus:border-brand-cyan transition-colors"
                    placeholder="Sponsorship, collaboration, general query..."
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-mono uppercase tracking-wider text-brand-light/80 mb-2"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows={5}
                    className="w-full px-4 py-3 bg-black border border-brand-surface text-white text-sm placeholder:text-brand-muted/60 focus:outline-none focus:border-brand-cyan transition-colors resize-none"
                    placeholder="Your message..."
                  />
                </div>

                <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-4">
                  <button
                    type="submit"
                    disabled={submitted || sending}
                    className="inline-flex items-center justify-center gap-2 bg-white text-black px-8 py-3 text-sm font-medium tracking-wide hover:bg-brand-cyan hover:text-white transition-colors disabled:opacity-50"
                  >
                    <Send size={15} />
                    {sending
                      ? "Sending..."
                      : submitted
                        ? "Message Sent"
                        : "Send Message"}
                  </button>

                  {error && (
                    <p className="text-sm text-brand-red">{error}</p>
                  )}
                  {submitted && (
                    <p className="text-sm text-brand-emerald">
                      Thank you! We’ll get back to you soon.
                    </p>
                  )}
                </div>
              </form>
            </div>

            {/* Contact Info */}
            <div className="lg:col-span-5 border border-brand-surface bg-brand-charcoal/90 p-6 sm:p-8 md:p-10 flex flex-col justify-between gap-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.2em] text-brand-muted mb-2">
                  Team Details
                </p>
                <h2 className="text-xl sm:text-2xl font-semibold uppercase tracking-widest text-brand-cyan mb-8">
                  Contact Information
                </h2>

                <div className="space-y-7">
                  {/* Email */}
                  <div className="flex items-start gap-4">
                    <div className="shrink-0 w-10 h-10 border border-brand-surface bg-black flex items-center justify-center text-brand-cyan">
                      <Mail size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-mono uppercase tracking-widest text-brand-muted mb-1">
                        Email
                      </p>
                      <a
                        href="mailto:dronaid.mit@gmail.com"
                        className="text-sm sm:text-base text-white hover:text-brand-cyan transition-colors"
                      >
                        dronaid.mit@gmail.com
                      </a>
                    </div>
                  </div>

                  {/* Phone / Leadership */}
                  <div className="flex items-start gap-4">
                    <div className="shrink-0 w-10 h-10 border border-brand-surface bg-black flex items-center justify-center text-brand-cyan">
                      <Phone size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-mono uppercase tracking-widest text-brand-muted mb-1">
                        Phone
                      </p>
                      <div className="space-y-3">
                        {leadershipContacts.map((person) => (
                          <div key={person.name}>
                            <p className="flex flex-wrap items-baseline gap-x-2 text-sm sm:text-base font-medium text-white">
                              <span>{person.name}</span>
                              <span className="text-xs font-mono text-brand-muted">
                                · {person.role}
                              </span>
                            </p>
                            <a
                              href={person.link}
                              className="text-sm text-brand-light/80 hover:text-brand-cyan transition-colors"
                            >
                              {person.phone}
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-start gap-4">
                    <div className="shrink-0 w-10 h-10 border border-brand-surface bg-black flex items-center justify-center text-brand-cyan">
                      <MapPin size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-mono uppercase tracking-widest text-brand-muted mb-1">
                        Workshop Location
                      </p>
                      <p className="text-sm sm:text-base font-medium text-white">
                        Workshop 4B, Opp. Techshila
                      </p>
                      <p className="text-sm text-brand-light/75">
                        Manipal Institute of Technology, Manipal, India
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Social Links */}
              <div className="pt-6 border-t border-brand-surface flex flex-wrap gap-3">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#E1306C]/45 bg-black/40 text-white/90 px-4 py-2 text-xs font-medium tracking-wide hover:bg-[#E1306C]/15 hover:border-[#E1306C] hover:text-white transition-colors"
                >
                  <Instagram size={14} className="text-[#E1306C]" />
                  @projectdronaid
                </a>

                <a
                  href="https://www.linkedin.com/company/dronaid/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-brand-surface bg-black/40 text-white/90 px-4 py-2 text-xs font-medium tracking-wide hover:border-brand-cyan hover:text-brand-cyan transition-colors"
                >
                  <Linkedin size={14} className="text-brand-cyan" />
                  LinkedIn
                </a>
              </div>
            </div>
          </div>
        </section>
        </div>
      </div>
    </div>
  );
};

export default Contact;
