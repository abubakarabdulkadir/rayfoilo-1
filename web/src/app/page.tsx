import { Hero } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { FAQ, Features, Footer, Manifesto, Marquee, Method, Plans, Score, Stats } from "@/components/landing/Sections";

export default function Home() {
  return (
    <main className="overflow-x-clip">
      <Nav />
      <Hero />
      <Marquee />
      <Manifesto />
      <Method />
      <Features />
      <Score />
      <Stats />
      <Plans />
      <FAQ />
      <Footer />
    </main>
  );
}
