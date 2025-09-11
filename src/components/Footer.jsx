// components/Footer.jsx
function Footer() {
  return (
    <footer className="w-full bg-gray-900 text-gray-400 py-6 ">
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Logo / App name */}
        <div className="text-lg font-semibold text-white">🎬 RateFlix</div>

        {/* Credits */}
        <p className="text-sm text-center">
          Made with <span className="text-red-500">❤️</span> by Arijit
        </p>
      </div>
    </footer>
  );
}

export default Footer;
