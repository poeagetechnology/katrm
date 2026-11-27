const constructionSlides = [
  {
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85',
    alt: 'Contemporary residential construction',
  },
  {
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85',
    alt: 'Premium commercial interior',
  },
  {
    image: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=85',
    alt: 'Modern renovated living space',
  },
];

export default function Hero() {
  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-slides" aria-hidden="true">
        {constructionSlides.map((scene, index) => (
          <img
            className="landing-slide"
            src={scene.image}
            alt=""
            key={scene.image}
            style={{ animationDelay: `${index * 8}s` }}
          />
        ))}
      </div>
      <div className="landing-shade" aria-hidden="true" />
      <div className="landing-hero-content">
        <h1 id="landing-title">KATRM</h1>
        <span className="landing-rule" aria-hidden="true" />
        <p>Trust the Process</p>
      </div>
    </section>
  );
}
