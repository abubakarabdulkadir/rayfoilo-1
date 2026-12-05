import { Hero } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { FAQ, Features, Footer, How, Overspend, Pricing, Score, Strip } from "@/components/landing/Sections";

export default function Home() {
  return (
    <main className="overflow-x-clip">
      <Nav />
      <Hero />
      <Strip />
      <How />
      <Overspend />
      <Score />
      <Features />
      <Pricing />
      <FAQ />
      <Footer />
    </main>
  );
}
