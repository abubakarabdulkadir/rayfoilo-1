import { Hero } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { NativeEntry } from "@/components/NativeEntry";
import { FAQ, Features, Footer, How, Overspend, Pricing, Score, Strip } from "@/components/landing/Sections";

export default function Home() {
  return (
    <main className="overflow-x-clip">
      <NativeEntry />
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
