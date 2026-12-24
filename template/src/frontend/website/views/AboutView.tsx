import { AboutHero } from "../sections/AboutHero";
import { OurStory } from "../sections/OurStory";
import { OurValues } from "../sections/OurValues";
import { ContactCTA } from "../sections/ContactCTA";

export function AboutView() {
  return (
    <>
      <AboutHero />
      <OurStory />
      <OurValues />
      <ContactCTA />
    </>
  );
}
