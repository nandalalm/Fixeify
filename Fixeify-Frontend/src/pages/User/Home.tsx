import Navbar from "../../components/User/Navbar";
import Hero from "../../components/User/Hero";
import ServiceCategories from "../../components/User/ServiceCategories";
import HowItWorks from "../../components/User/HowItWorks";
import WhyFixeify from "../../components/User/WhyFixeify";
import ProBanner from "../../components/User/ProBanner";
import FinalCta from "../../components/User/FinalCta";
import Footer from "../../components/User/Footer";
import { useSmoothScroll } from "../../hooks/useSmoothScroll";

function Home() {
  useSmoothScroll();

  return (
    <div className="flex flex-col min-h-screen dark:bg-gray-900">
      <Navbar hideOnScroll />
      <main className="flex-1">
        <Hero />
        <ServiceCategories />
        <HowItWorks />
        <WhyFixeify />
        <FinalCta />
        <ProBanner />
      </main>
      <Footer />
    </div>
  );
}

export default Home;
