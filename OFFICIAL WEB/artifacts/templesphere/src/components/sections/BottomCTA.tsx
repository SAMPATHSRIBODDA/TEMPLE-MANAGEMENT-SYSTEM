import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";

export function BottomCTA() {
  return (
    <section className="py-24 bg-[#FAF7EF]">
      <div className="container mx-auto px-4 md:px-8">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="relative rounded-3xl overflow-hidden bg-[#652D27] border border-[#C69A45]/40 px-8 py-20 text-center shadow-xl"
        >
          <div className="relative z-10 max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-5xl font-bold text-[#FAF7EF] mb-5 leading-tight">
              Ready to Digitize Your Temple?
            </h2>
            <p className="text-[#FAF7EF]/85 text-lg mb-10">
              Join temples across India that have transformed their operations with TIRTHA. Start your free 30-day trial today — no credit card required.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="bg-[#FFFFFF] text-[#652D27] hover:bg-[#FAF7EF] text-base px-8 font-semibold shadow-md"
                asChild
                data-testid="button-cta-book-demo"
              >
                <Link href="/book-demo">
                  Book a Free Demo
                  <ArrowRight size={16} className="ml-2" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-[#C69A45] text-[#FAF7EF] bg-transparent hover:bg-[#C69A45] hover:text-[#49332C] text-base px-8"
                asChild
                data-testid="button-cta-contact"
              >
                <Link href="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
