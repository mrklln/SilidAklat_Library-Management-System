import bannerImg from "../../assets/member-hero.jpg";

export default function WelcomeBanner({ name, heading, subtitle }) {
  const title = heading ?? (name ? `Welcome back, ${name}!` : "Welcome back!");
  const text = subtitle ?? "Discover, read, and grow with our library.";

  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-slate-800 text-white shadow-sm">
      <img
        src={bannerImg}
        alt=""
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-slate-900/80 via-slate-900/40 to-transparent" />

      <div className="px-8 py-12 sm:py-14">
        <h1 className="text-3xl font-extrabold [text-shadow:0_2px_6px_rgba(0,0,0,0.6)] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-lg text-white/95 [text-shadow:0_1px_4px_rgba(0,0,0,0.6)]">
          {text}
        </p>
      </div>
    </section>
  );
}