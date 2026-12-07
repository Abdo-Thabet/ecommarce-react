import PageHero from "../components/PageHero";
import Icon from "../icons";

interface StaticContent {
  title: string;
  sub: string;
  icon: string;
  body: string[];
}

const CONTENT: Record<string, StaticContent> = {
  about: { title: "About FreshCart", sub: "Your one-stop shop for fresh products", icon: "fas:seedling", body: ["FreshCart started with one simple idea: groceries should be fresh, affordable and delivered fast.", "Today we serve thousands of customers with products across electronics, fashion, beauty, home and groceries.", "We work with trusted brands and local suppliers to keep quality high and prices fair."] },
  contact: { title: "Contact Us", sub: "We are here to help 24/7", icon: "fas:headset", body: ["Call us on +1 (800) 123-4567", "Email: support@freshcart.com", "Address: 123 Commerce Street, New York, NY 10001"] },
  deals: { title: "Today's Deals", sub: "The best offers picked for you", icon: "fas:tags", body: ["Use code ORGANIC40 for 40% off selected organic fruits.", "New arrivals get 25% off with code FRESH25.", "Deals refresh every day, so check back often."] },
  "track-order": { title: "Track Your Order", sub: "See where your order is right now", icon: "fas:truck-fast", body: ["Sign in and open My Orders to see the live status of every order.", "You can also open any order to see its items, address and payment status."] },
  delivery: { title: "Delivery Information", sub: "Fast and free delivery", icon: "fas:truck", body: ["Free shipping on orders over 500 EGP.", "Same-day delivery is available in most areas for orders placed before 2 PM.", "Delivery usually takes 2 to 5 business days."] },
  help: { title: "Help Center", sub: "Answers to common questions", icon: "fas:circle-question", body: ["How do I track my order? Open My Orders after signing in.", "How do I return an item? Contact support within 14 days of delivery.", "How do I change my password? Go to Profile then Change password."] },
  shipping: { title: "Shipping Info", sub: "How we ship your orders", icon: "fas:truck-fast", body: ["Orders are packed within 24 hours.", "Shipping is free for orders above 500 EGP.", "You will receive a confirmation once your order ships."] },
  returns: { title: "Returns & Refunds", sub: "Easy 14-day returns", icon: "fas:arrow-rotate-left", body: ["Return any unused item within 14 days for a full refund.", "Keep the original packaging.", "Refunds are processed within 5 business days."] },
  privacy: { title: "Privacy Policy", sub: "How we handle your data", icon: "fas:shield-halved", body: ["We only collect the information needed to process your orders.", "Your payment details are handled by our secure payment provider.", "We never sell your personal data."] },
  terms: { title: "Terms of Service", sub: "The rules of using FreshCart", icon: "fas:box", body: ["By using FreshCart you agree to provide accurate account information.", "Prices and availability may change without notice.", "Abuse of the platform may lead to account suspension."] },
  cookies: { title: "Cookie Policy", sub: "How we use cookies", icon: "fas:circle-question", body: ["We use cookies to keep you signed in and remember your cart.", "You can clear cookies from your browser at any time.", "Disabling cookies may affect some features."] },
};

export default function StaticPage({ page }: { page: string }) {
  const c = CONTENT[page] || CONTENT.about;
  return (
    <div className="min-h-screen bg-gray-50/50">
      <PageHero icon={c.icon} crumbs={[{ label: c.title }]} title={c.title} subtitle={c.sub} />
      <div className="container mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl shadow-sm p-8 max-w-3xl mx-auto space-y-4">
          {c.body.map((t, i) => <p key={i} className="text-gray-600 leading-relaxed">{t}</p>)}
          <a href="/products" className="inline-flex items-center gap-2 text-primary-600 font-semibold hover:text-primary-700 pt-2">Start shopping<Icon name="fas:arrow-right" /></a>
        </div>
      </div>
    </div>
  );
}
