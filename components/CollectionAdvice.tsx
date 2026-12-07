import Link from "@/src/compat/Link";
import { FEATURED_COLLECTION_SLUGS, getCategoryBySlug } from "@/utils/categorySlug";
import { serializeJsonLd } from "@/utils/seo";

const guides: Record<string, { title: string; body: string; questions?: { title: string; answer: string }[] }> = {
  sneakers: {
    title: "Choose sneakers for your routine",
    body: "Think about where you will wear your sneakers most: commuting, casual outings or everyday walking. Compare the listed sizes and colour options, and use the size guide before selecting a pair.",
    questions: [
      { title: "How can I compare sneaker prices?", answer: "Each product shows its current price in LKR. Open a style to compare colours and available sizes, then review the delivery charge at checkout when comparing your total cost." },
      { title: "Are the same styles available for men and women?", answer: "Check the product's listed sizing and available options rather than relying only on its gender label. Size availability varies by colour, and different styles can fit differently." },
    ],
  },
  "running-shoes": {
    title: "Find the right fit for your runs",
    body: "Consider your usual running surface, distance and preferred fit. Check each product's description for its intended use; casual sneakers and running footwear can serve different needs. Contact us if a fit or construction detail is missing.",
    questions: [
      { title: "What are the running shoe prices in Sri Lanka?", answer: "The products above show current neverbe. prices in Sri Lankan rupees. Open a pair to see available colours and sizes. Delivery charges are shown at checkout so you can compare the full order cost." },
      { title: "How do I choose a running shoe size?", answer: "Measure both feet and compare the longer measurement with the product size guide. Check which sizing system is shown, allow for the socks you will wear, and select your colour before checking size availability. Ask us if a product's measurements are unclear." },
      { title: "Can I use the same shoes for running and the gym?", answer: "Match footwear to the activity described on its product page. A casual style or a shoe intended for running may not suit every gym activity. Compare the sports-shoe collection and ask about the exact model before ordering." },
    ],
  },
  "slides-sandals": {
    title: "Choose your everyday slides, slippers or sandals",
    body: "Compare the available sizes, strap shape and coverage in the product photos. Think about indoor wear, poolside grip or daily errands, and check the size guide instead of assuming all brands fit alike.",
    questions: [
      { title: "What is the difference between slides and sandals?", answer: "Slides usually have an open back and a band across the foot; sandals can have additional straps or a heel fastening. Compare the actual product photos for coverage and fastening, as designs vary." },
      { title: "How do I check slide and slipper sizes in Sri Lanka?", answer: "Choose a style and colour to see its size options and price in LKR. Compare the size guide with your foot measurement and contact us if you need dimensions. Do not assume your sneaker size will fit every slide." },
      { title: "Is Cash on Delivery available for slides and slippers?", answer: "Yes, Cash on Delivery, KOKO instalments and card payments via PayHere are available across Sri Lanka, with exact delivery charges shown at checkout." },
    ],
  },
  "sports-shoes": {
    title: "Choose the right sports & gym shoes",
    body: "Match your shoe to your routine: flat, stable bases suit weight training and gym circuits, while breathable mesh trainers support cardio and agility sessions. Compare current prices in LKR and check UK/EU sizing before ordering.",
    questions: [
      { title: "What shoes are best for the gym in Sri Lanka?", answer: "Look for stable soles with firm heel support for gym workouts, or versatile cross-trainers if you mix weights with treadmill sessions. Check each product description for cushioning and upper construction." },
      { title: "Are men's and women's gym shoe sizes listed in EU or UK?", answer: "Open any product page to view its exact available sizes and open the Size Guide to match centimetre foot measurements." },
      { title: "How much are sports shoes at neverbe.?", answer: "Every product lists its current price in Sri Lankan rupees (LKR). Regular-priced shoes also include a 7-day size exchange window subject to our exchange policy." },
    ],
  },
  "casual-shoes": {
    title: "Find comfortable casual shoes for daily wear",
    body: "Look for versatile low-top and everyday silhouettes that pair cleanly with jeans, chinos or shorts. Compare colourways, upper materials and size stock across brands in LKR.",
    questions: [
      { title: "How do I pick the right casual shoe size online?", answer: "Measure your longer foot in centimetres and match it against the product size guide before ordering. If you are between sizes, reach out on WhatsApp for model-specific fit guidance." },
      { title: "Can I pay Cash on Delivery for casual shoes?", answer: "Yes. Choose Cash on Delivery, card payment or KOKO 3-month instalments at checkout anywhere in Sri Lanka." },
    ],
  },
  boots: {
    title: "Check the fit before choosing boots",
    body: "Consider ankle coverage, fastening and the socks you plan to wear. Review the product photos and available sizes in LKR, and ask our team about any construction details that aren't listed.",
    questions: [
      { title: "Should I size up when buying boots online?", answer: "Check the size chart in centimetres and leave slight room if you plan to wear thicker socks. Regular-priced boots qualify for size exchanges within 7 days if unworn." },
    ],
  },
  "formal-shoes": {
    title: "Select formal & office shoes with the right fit",
    body: "Compare toe shapes, leather-look finishes and sole profiles for office wear, weddings and formal occasions across Sri Lanka. Review listed LKR prices and size charts before ordering.",
  },
  "chunky-shoes": {
    title: "Compare chunky sneakers & statement soles",
    body: "Chunky silhouettes combine layered uppers with bold midsoles. Check heel height, weight and available sizes on each product page before placing your order.",
  },
  "outdoor-hiking-shoes": {
    title: "Choose outdoor & trail footwear for Sri Lankan terrain",
    body: "Look for grippy lug outsoles and protective uppers designed for wet trails, hill-country hikes and rough surfaces. Compare listed sizes and LKR prices before ordering.",
  },
  "mens-clothing": {
    title: "Build your everyday wardrobe",
    body: "Choose clothing around how you plan to wear it: casual daily outfits, smart-casual layering, or relaxed weekend wear. Check the listed fit and available sizes. If garment measurements or fabric information aren't provided, contact us before ordering.",
  },
  activewear: {
    title: "Choose clothing for your training",
    body: "Think about your workout, preferred coverage and freedom of movement. Check each product's listed fabric and fit where available; ask our team about missing measurements before choosing a size.",
  },
  "sports-apparel": {
    title: "Choose apparel for your activity",
    body: "Match your clothing to your activity, preferred fit and layering needs. Review the product description and available sizes, and contact us when you need more information about fabric or garment measurements.",
  },
  accessories: {
    title: "Complete your everyday kit",
    body: "Compare the product's listed dimensions, size options and photos to check that it suits your needs. For bags, socks and other accessories, contact us if a capacity, fit or material detail isn't listed.",
  },
  offers: {
    title: "Compare the offer before you order",
    body: "Review the current price in Sri Lankan rupees, available sizes and any promotion conditions. Coupon and bundle terms can differ; checkout confirms the applicable discounts and delivery fee for your order.",
  },
  combos: {
    title: "Check what's included in your bundle",
    body: "Open a bundle to review its included products, selection requirements and current price. Choose the available options for each item, and review the order total and delivery fee before confirming.",
  },
  "new-arrivals": {
    title: "Explore the latest additions",
    body: "Compare newly listed styles by their product details, available sizes and price in Sri Lankan rupees. Use the size guide and product photos to narrow down your choice, or ask our team for help with fit.",
  },
};

export default function CollectionAdvice({
  collection = "products",
}: {
  collection?: string;
}) {
  const guide = guides[collection] || {
    title: "Find your next everyday essential",
    body: "Browse footwear, clothing and accessories by category, size and current availability. Compare product details and prices in Sri Lankan rupees. Check the size guide or contact our team if you need help choosing a fit.",
  };
  const faqSchema =
    guide.questions && guide.questions.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: guide.questions.map((question) => ({
            "@type": "Question",
            name: question.title,
            acceptedAnswer: {
              "@type": "Answer",
              text: question.answer,
            },
          })),
        }
      : null;

  return (
    <section
      className="collection-advice"
      aria-labelledby="collection-advice-title"
    >
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
        />
      )}
      <div>
        <h2 id="collection-advice-title">{guide.title}</h2>
        <p>{guide.body}</p>
        {guide.questions?.map((question) => (
          <details key={question.title} className="collection-question">
            <summary>{question.title}</summary>
            <p>{question.answer}</p>
          </details>
        ))}
      </div>
      <div>
        <h2>Ordering in Sri Lanka</h2>
        <p>
          Delivery charges and available payment methods are confirmed at
          checkout. Read the delivery and exchange policy before ordering, or
          contact us with a question about a product.
        </p>
        <div className="collection-advice-links">
          <Link href="/policies/shipping-return-policy">
            Delivery &amp; exchanges
          </Link>
          <Link href="/contact">Ask about a product</Link>
        </div>
      </div>
      <div>
        <h2>Explore collections</h2>
        <div className="collection-advice-links">
          {FEATURED_COLLECTION_SLUGS.filter((slug) => slug !== collection).map((slug) => (
            <Link key={slug} href={`/collections/${slug}`}>
              {getCategoryBySlug(slug)!.h1}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
