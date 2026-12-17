// A guest post can provide its own author object with the same fields.
export const defaultAuthor = {
  name: 'Valerie Saindon',
  portrait: '/assets/valerie-original-20261020.webp',
  bio: 'Valerie Saindon is a yoga teacher, marketing strategist, business mentor, Associate Neuroplastician and founder of YogaRise. With over 20 years of experience teaching movement, she combines business knowledge and coaching to help yoga professionals build sustainable careers and businesses.',
};

// Fill the last recommendation until there are three other published posts.
export const surveyReportCard = {
  href: '/yoga-teacher-industry-survey/report/',
  title: 'What Yoga Teachers Need After Training',
  imageSrc: '/assets/demo-20260911/industry.webp',
  imageWidth: 768,
  imageHeight: 512,
  imageAlt: 'Illustration of a speaker addressing a yoga industry audience',
  excerpt: 'Explore findings from 126 survey responses on professional support, sustainable careers and what yoga teachers want from the industry.',
};

// Published articles feed both the homepage and the generated article pages.
export const articles = [
  {
    slug: 'marketing-your-yoga-classes',
    title: 'Marketing Your Yoga Classes: Connect the Way You Teach',
    seoTitle: 'Marketing Your Yoga Classes: 3 Ways to Connect | YogaRise',
    metaDescription: 'Learn how to market your yoga classes with a personal approach. Speak to students’ needs, show your personality and make it easier for people to book.',
    date: '2026-12-17',
    status: 'published',
    imageSrc: '/assets/marketing-your-yoga-classes.webp',
    imageSrcSmall: '/assets/marketing-your-yoga-classes-768.webp',
    imageWidth: 1536,
    imageHeight: 1024,
    imageAlt: 'Illustration of a yoga teacher guiding students through a side stretch in a sunlit studio',
    excerpt: 'Bring the connection you create in class into your marketing. Explore three simple principles: personalise, personify and promote.',
    source: 'https://docs.google.com/document/d/1rplgTw4ui6SSQBxbS6nvRYOpU4QTAaUO1feKmXU78Hg/edit',
    byline: 'By Valerie Saindon, yoga teacher and founder of YogaRise',
    cta: { label: 'Explore YogaRise events', href: '/events/' },
    body: `
      <p class="article-lead">You’ve planned a class you’re excited to teach. You know what you want to share and how it could support your students.</p>
      <p>Then you sit down to promote it.</p>
      <p><em>“Join me for yoga this Tuesday. All levels welcome.”</em></p>
      <p>There’s nothing wrong with that invitation. But does it give someone enough to recognise that this class could be for them?</p>
      <p>As yoga teachers, we already know something about connection. We notice who’s in the room, listen to what people need and adapt how we communicate.</p>
      <p>Those skills have a place in our marketing too.</p>
      <p>At our first YogaRise Industry Connect, I shared a simple approach: <strong>personalise, personify and promote.</strong> Here’s how you can use it to help the right people find your classes and feel comfortable taking the next step.</p>
      <h2>1. Personalise: Speak to the person you want to reach</h2>
      <p>When you plan a class, you consider the people you’re teaching. Your marketing deserves the same attention.</p>
      <p>What are they hoping for? What might they be wondering before booking? What could make them hesitate?</p>
      <p>Someone considering an arm-balancing workshop might be curious about crow pose but worried about face planting. Someone returning after a long break might wonder whether they’ll keep up.</p>
      <p>You can acknowledge those thoughts in your invitation.</p>
      <p>For example:</p>
      <p><strong>“Join my beginner arm-balancing workshop. We’ll explore inversions.”</strong></p>
      <p>Could become:</p>
      <p><strong>“Ever tried crow pose and worried you’d face-plant? In this beginner workshop, we’ll explore balance step by step, with options to help you build confidence.”</strong></p>
      <p>The second version gives someone more to recognise. It helps them picture what they’ll learn and how you’ll support them.</p>
      <p>The same applies to a gentler offering.</p>
      <p><strong>“Slow flow yoga. Tuesday evenings. All levels welcome.”</strong></p>
      <p>Could become:</p>
      <p><strong>“Looking for a gentle way to get moving again? Join a slower-paced class with time to explore each movement and options to suit where you’re at.”</strong></p>
      <p>You don’t need to guess what people are thinking. Listen to the questions students ask before class, in enquiries and after workshops. Their words can help you explain your offering more clearly.</p>
      <p><strong>Before your next post, ask: What might this person need to hear before they feel comfortable joining?</strong></p>
      <h2>2. Personify: Bring more of you into your marketing</h2>
      <p>Think about a yoga teacher you keep going back to. What draws you to their class?</p>
      <p>Their knowledge and experience matter. But so does the personality they bring into the room. How they set and hold the space. How they make you laugh. How they encourage you beyond your comfort zone while helping you feel supported. How they build their classes slightly differently.</p>
      <p>Those qualities are part of why people choose you too. <strong>Give them room in your marketing.</strong></p>
      <p>Show your smiling face. Let people hear your voice. Be proud of your accent. Share your experience, but also the things you’re still figuring out.</p>
      <p>It took me a long time to understand this: I didn’t need to present myself as the perfect yoga teacher to have something valuable to offer.</p>
      <p>You can share a pose you’re working on, something that challenged you or a lesson that changed how you teach. Those moments give people a fuller picture of the person they’ll meet in class.</p>
      <p>Choose what you feel comfortable sharing. A little humour, an honest reflection or a glimpse of your own learning can help someone feel more at ease about theirs.</p>
      <p><strong>Ask yourself: Can people get a sense of me through my marketing, or could these words belong to any yoga teacher?</strong></p>
      <h2>3. Promote: Give yourself permission to keep inviting people</h2>
      <p>You’ve posted about your workshop a few times. You know the date, the details and exactly what you’ve said about it.</p>
      <p>It can start to feel repetitive.</p>
      <p>But your future students may have missed those invitations. They might have seen one while distracted, meant to check their calendar or needed more information before deciding.</p>
      <p><strong>My rule of thumb: if you’re not a little sick of hearing yourself talk about your offering, you probably haven’t promoted it enough.</strong></p>
      <p>That’s your cue to keep inviting people. Bring the first two Ps with you: <strong>personalise the message to your students and let your personality come through.</strong></p>
      <p>Each invitation can explore a different reason to join or answer a question:</p>
      <ul>
        <li>Who is this class or workshop for?</li>
        <li>What will they experience or learn?</li>
        <li>What might make them hesitate?</li>
        <li>How will you support them?</li>
      </ul>
      <p>For an arm-balancing workshop, one post might acknowledge the fear of falling. Another could show you practising, wobbling and laughing along the way. A third might explain how you’ll guide beginners through their first steps.</p>
      <p>You’re giving people more opportunities to recognise themselves in your offering and get to know your approach.</p>
      <p>Keep the date, location and booking instructions easy to find each time, so someone discovering it for the first time has what they need.</p>
      <h2>4. Make the next step easy</h2>
      <p>Once someone is interested, check how straightforward it is to join.</p>
      <p>Can they quickly find the date, time, location and price? Is it clear whether the class suits their experience? Do they know what to bring?</p>
      <p>Then tell them exactly how to book.</p>
      <p>“Book through the link in our bio” is clearer than “Get involved”. If you’re taking enquiries by message, explain what to send and what happens next.</p>
      <p>Try following the booking process yourself on your phone. Notice where you have to search, guess or wait.</p>
      <p>The systems behind your marketing can make this easier for you too. Keep your event details in one place, reuse a simple promotional template and choose a channel you can show up on consistently.</p>
      <h2>Try it with one offering</h2>
      <p>Pick one class or workshop you’d like more people to discover.</p>
      <p>Write down:</p>
      <ul>
        <li><strong>The person:</strong> Who would benefit from this?</li>
        <li><strong>The hesitation:</strong> What might stop them joining?</li>
        <li><strong>Your approach:</strong> How will you support them?</li>
        <li><strong>The invitation:</strong> What do they need to do next?</li>
      </ul>
      <p>Use those answers to write a short invitation in your own voice.</p>
      <p>You don’t need to fit every detail into every post.</p>
      <p><strong>Your care for students already shapes how you teach. Let it shape how you invite them into the room too.</strong></p>
      <h2>Keep learning with YogaRise</h2>
      <p>Watch my <strong>Marketing That Connects</strong> presentation in the YogaRise Industry Connect replay:</p>
      <a class="button button-dark" href="/events/the-yoga-industry-connect-online/?start=2419#replay">Watch the replay <span aria-hidden="true">→</span></a>
      <p>For more support with the business of teaching yoga, explore our upcoming events and community gatherings.</p>
    `,
  },
  {
    slug: 'what-does-your-yoga-career-actually-earn-you',
    title: 'What Does Your Yoga Career Actually Earn You?',
    date: '2026-09-09',
    status: 'published',
    imageSrc: '/assets/income-article-v1-1536.webp',
    imageSrcSmall: '/assets/income-article-v1-768.webp',
    imageWidth: 1536,
    imageHeight: 1024,
    imageAlt: 'Illustration of a woman reviewing her business finances with a calculator and laptop',
    excerpt: 'Look beyond your class rate. Understand your income, expenses and the time behind your teaching, so you can make more intentional decisions.',
    source: 'https://docs.google.com/document/d/1qUOHXVk-44ER_QR6oq8oGLQKL_HRmyePdiivpYwUX3A/edit',
    cta: { label: 'Use the YogaRise calculator', href: '/yoga-teacher-income-calculator/' },
    body: `
      <p class="article-lead">Being a yoga teacher isn't just about what you get paid for a class.</p>
      <p>There are expenses.<br />Travel.<br />Insurance.<br />Training.<br />Admin.<br />Preparation.</p>
      <p>And all the time that happens before and after you step onto the mat.</p>
      <p>When you look at everything together, you might see a very different picture.</p>
      <h2>Understanding the real numbers</h2>
      <p>Many yoga teachers know exactly what they earn per class.</p>
      <p>But how much does that class actually contribute to your business?</p>
      <p>If you're paid $60 for a one-hour class, but spend another hour travelling, preparing and managing the admin around it, your time investment is very different from the number on the invoice.</p>
      <p>And that's before your business expenses.</p>
      <p>Understanding this isn't about judging whether you're charging enough.</p>
      <p>It's about having better information.</p>
      <h2>Your numbers are information, not a judgement.</h2>
      <p>There isn't ONE right way to build a yoga career.</p>
      <p>Some teachers want to teach several classes a week.</p>
      <p>Others want to focus on private clients.</p>
      <p>Some are drawn to retreats, workshops or corporate yoga.</p>
      <p>Others want to build education, online offerings or a studio.</p>
      <p>The goal isn't to tell you which path to choose.</p>
      <p>It's to understand whether <strong>the model you're currently building supports the life and career you want.</strong></p>
      <h2>What if you don't need to teach more?</h2>
      <p>When teachers want to increase their income, the first thought can often be:</p>
      <blockquote>“I need to teach more classes.”</blockquote>
      <p>But more hours aren't the only lever.</p>
      <p>You could explore:</p>
      <ul><li>Increasing your rates</li><li>Offering private sessions</li><li>Developing workshops</li><li>Exploring corporate yoga</li><li>Running retreats</li><li>Creating different offers</li><li>Reducing unnecessary expenses</li><li>Changing the mix of work you do</li></ul>
      <p>Sometimes a small change can have a meaningful impact on the overall model.</p>
      <h2>Start with your numbers.</h2>
      <p>We've created the <strong><a href="/yoga-teacher-income-calculator/">YogaRise Pricing &amp; Income Calculator</a></strong> to help you get a clearer picture of your current business.</p>
      <p>Simply enter your income, teaching hours, expenses and other relevant numbers.</p>
      <p>The calculator will then give you an overview of your business, including your estimated income, expenses and effective hourly rate, <strong>along with some areas you might want to explore next.</strong></p>
      <p><strong>No judgement. No “right” answer. Just better information to help you make more intentional decisions.</strong></p>
      <h2>Because a sustainable yoga career starts with understanding what you're building.</h2>
    `,
  },
  {
    slug: 'does-your-marketing-support-the-business-youre-building',
    title: 'Does Your Marketing Support the Business You’re Building?',
    date: '2026-09-09',
    status: 'published',
    imageSrc: '/assets/marketing-article-v1-1536.webp',
    imageSrcSmall: '/assets/marketing-article-v1-768.webp',
    imageWidth: 1536,
    imageHeight: 864,
    imageAlt: 'Illustration of a man working on a laptop and taking a call at a yoga studio',
    excerpt: 'More content is not always the answer. Step back and explore whether your positioning, offers and marketing help people take the next step.',
    source: 'https://docs.google.com/document/d/1e68oDkvZXTkI_DkDU-a46tgA6sOdTncTP3HTQfE_JPs/edit',
    // Keep inactive until the Health Check page and its assessment are both released.
    cta: { label: 'Take the free YogaRise Marketing Health Check', href: null },
    body: `
      <p class="article-lead">Marketing can easily become another thing on the to-do list: post more, create more, show up more.</p>
      <p>But before you add more to your marketing, it can be useful to step back and look at what you already have.</p>
      <p>Is your positioning clear? Are your offers easy to understand? Are you reaching the right people? And when someone is interested, is it easy for them to take the next step?</p>
      <p>That's what the YogaRise Marketing Health Check is designed to help you explore.</p>
      <h2>Being visible isn't the same as being clear.</h2>
      <p>Someone might discover your Instagram and still not understand:</p>
      <ul><li>What you actually offer.</li><li>Who you work with.</li><li>What makes your approach different.</li><li>Why they should choose you.</li><li>Or what they should do next.</li></ul>
      <p>And when those pieces aren't clear, posting more rarely solves the underlying problem.</p>
      <h2>Think about your marketing as a journey.</h2>
      <ol class="article-journey"><li>Someone discovers you.</li><li>They become interested.</li><li>They start to understand what you do.</li><li>They develop trust.</li><li>They decide they want to work with you.</li><li>They know how to take the next step.</li></ol>
      <p>Your marketing needs to support that journey.</p>
      <p>Not every post needs to sell something. But your overall marketing should make that journey easier.</p>
      <h2>Start with the foundations.</h2>
      <p>At YogaRise, we believe building a sustainable yoga career requires more than being a great teacher.</p>
      <p>You also need to understand the business around your work.</p>
      <p>And marketing is part of that.</p>
      <p>That doesn't mean becoming an influencer.</p>
      <p>It doesn't mean posting every day.</p>
      <p>It doesn't mean turning yourself into a personal brand that doesn't feel like you.</p>
      <p>It means being able to communicate your value clearly to the people you want to reach.</p>
      <h2>So, how healthy is your marketing?</h2>
      <p>We've created the <strong>YogaRise Marketing Health Check</strong> to help you find out.</p>
      <p>The scorecard looks at seven areas:</p>
      <ul><li><strong>Positioning</strong> - Can people understand what you do?</li><li><strong>Offer</strong> - Is it clear how they can work with you?</li><li><strong>Online presence</strong> - Does your digital presence reflect your professionalism?</li><li><strong>Content &amp; visibility</strong> - Are you reaching the right people?</li><li><strong>Trust &amp; connection</strong> - Are you building credibility and relationships?</li><li><strong>Conversion</strong> - Is it easy for interested people to take the next step?</li><li><strong>Strategy</strong> - Are you marketing intentionally?</li></ul>
      <p>You'll receive an overall score as well as a breakdown of each area.</p>
      <p>Most importantly, you'll identify <strong>where to focus next.</strong></p>
      <h2>You don't need to fix everything.</h2>
      <p>This is probably the most important part.</p>
      <p>If your positioning is unclear, creating more content isn't necessarily the answer.</p>
      <p>If people understand your offer but don't know how to book, you may not need more followers.</p>
      <p>If your marketing is strong but you're exhausted by constantly creating content, you might need a simpler system.</p>
      <p><strong>The right next step depends on where you are.</strong></p>
      <p>That's why we created the scorecard.</p>
      <p>Not to give you another list of things you <em>should</em> be doing.</p>
      <p>But to help you understand what might actually matter most.</p>
      <h2>Your marketing is there to support your business.</h2>
      <p>Not become your business.</p>
    `,
  },
];
