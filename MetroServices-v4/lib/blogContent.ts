// Guide text, moved out of BlogDetail so it is easy to edit. **bold**, ### headings and '- ' bullets are rendered properly.
export const getBlogContent = (name: string, id: string): string => {
    // Custom content for Premium Catering
    if (id === 'e4') {
      return `
        Experience the finest culinary journey with METRO ALL IN SERVICES Premium Catering. We understand that food is the soul of any event, which is why we offer a specialized menu that caters to every palate. 

        Our signature offerings include authentic **Hyderabadi and Lucknowi Biryani**, prepared with aromatic basmati rice, tender meat, and a secret blend of exotic spices. Whether you crave **Chicken Dum Biryani**, **Mutton Biryani**, or **Veg Supreme Biryani**, our chefs deliver perfection in every handi.

        For chicken lovers, we present an extensive range of starters and main courses, including **Butter Chicken**, **Chicken Tikka**, **Kadai Chicken**, and **Tandoori Kebabs**, all cooked to juicy perfection. 

        We handle everything from intimate gatherings to grand weddings, ensuring high hygiene standards, live counters, and elegant presentation. Let us make your special occasion delicious and memorable.
      `;
    }

    // Custom content for Income & Caste merged
    if (id === 's2') {
      return `
        Navigating government documentation can be complex, but METRO ALL IN SERVICES makes it simple. We provide comprehensive assistance for both **Income Certificates** and **Caste Certificates**, ensuring you have the vital documents needed for education, jobs, and subsidies.

        ### Income Certificate
        An Income Certificate is an official statement provided by the state government confirming the annual income of a family. It is essential for:
        - Claiming scholarships and fee concessions in colleges.
        - Availing government subsidies and welfare schemes.
        - Obtaining reservations in certain job categories.

        We guide you through the process of compiling proofs (salary slips, IT returns, land records) and ensure your application is filed correctly with the local Tehsil or Revenue Department.

        ### Caste Certificate
        A Caste Certificate is a crucial document for confirming an individual's specific caste (SC/ST/OBC). It is mandatory for:
        - School and College admissions under reserved quotas.
        - Government job applications.
        - Election candidature in reserved constituencies.

        Our experts assist in verifying your lineage documents and family records to facilitate a smooth application process. We handle the paperwork so you don't have to worry about rejections due to technical errors.
      `;
    }

    // Default content for other services
    return `Our premium ${name} service is designed to provide unparalleled convenience and reliability. In today's fast-paced world, navigating the complexities of ${name.toLowerCase()} can be overwhelming, which is why METRO ALL IN SERVICES handles every detail with precision. We pride ourselves on using industry-standard practices and verified specialists to ensure that your needs are met with the highest quality of service. From initial consultation to final delivery, METRO ensures a seamless, transparent, and hassle-free experience that prioritizes your satisfaction and peace of mind. Trust METRO ALL IN SERVICES to bring the best solutions directly to you.`;
  };
