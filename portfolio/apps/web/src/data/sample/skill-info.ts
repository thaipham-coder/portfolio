// Giải thích từng skill cho người không lập trình (ví dụ recruiter), hiện trong
// hover card của chip skill. Copy từ repo mẫu (lib/skill-info.ts) nhưng BỎ
// `projects`/`alsoIn` vì bản tạm thời không có dữ liệu "Used in my projects".

export type SampleSkillInfo = {
  /** what it is, in a sentence or two */
  what: string;
  /** what else people build with it */
  uses: string;
  href: string;
  linkLabel: string;
};

export const skillInfo: Record<string, SampleSkillInfo> = {
  PyTorch: {
    what: "The most widely used toolkit for building and training neural networks, made by Meta. It's how researchers and companies turn data into working AI models.",
    uses: 'Chatbots, image generators, medical imaging, self-driving car perception.',
    href: 'https://pytorch.org',
    linkLabel: 'pytorch.org',
  },
  TensorFlow: {
    what: "Google's toolkit for building and training machine-learning models, and for running them in apps, on servers, phones and in the browser.",
    uses: 'Recommendation systems, AI features inside mobile apps, large production systems.',
    href: 'https://www.tensorflow.org',
    linkLabel: 'tensorflow.org',
  },
  Keras: {
    what: 'A beginner-friendly way to build neural networks: you stack layers like building blocks in a few lines of Python. It runs on top of TensorFlow, PyTorch or JAX.',
    uses: 'Quick prototypes, image classifiers, forecasting, teaching deep learning.',
    href: 'https://keras.io',
    linkLabel: 'keras.io',
  },
  'scikit-learn': {
    what: 'The standard Python library for classic machine learning: predicting, sorting and grouping data without needing a huge neural network.',
    uses: 'Spam filters, sales forecasts, customer segments, fraud detection.',
    href: 'https://scikit-learn.org',
    linkLabel: 'scikit-learn.org',
  },
  Transformers: {
    what: "Hugging Face's library for downloading, running and fine-tuning ready-made AI models (chatbots, translators, summarisers) in a few lines of code.",
    uses: 'Chat assistants, translation, summarising documents, smarter search.',
    href: 'https://huggingface.co/docs/transformers',
    linkLabel: 'Hugging Face docs',
  },
  Diffusers: {
    what: "Hugging Face's library for image-generation models like Stable Diffusion. It runs the step-by-step process that turns random noise into a picture.",
    uses: 'Text-to-image apps, product mock-ups, image editing and upscaling.',
    href: 'https://huggingface.co/docs/diffusers',
    linkLabel: 'Hugging Face docs',
  },
  PEFT: {
    what: 'Short for parameter-efficient fine-tuning. Instead of retraining a whole AI model, you train a small add-on, which cuts the cost and hardware needed dramatically.',
    uses: "Teaching a model a company's tone, data or field on a single GPU.",
    href: 'https://huggingface.co/docs/peft',
    linkLabel: 'Hugging Face docs',
  },
  Unsloth: {
    what: 'An open-source tool that makes fine-tuning language models much faster and lighter on memory, so big models can be trained on one affordable GPU.',
    uses: 'Fine-tuning chatbots and assistants on a small budget.',
    href: 'https://unsloth.ai',
    linkLabel: 'unsloth.ai',
  },
  Python: {
    what: 'The most popular programming language for AI and data work. It reads almost like plain English and has a library for nearly everything.',
    uses: 'Web back-ends, automation, data analysis, robotics, scientific research.',
    href: 'https://www.python.org',
    linkLabel: 'python.org',
  },
  NumPy: {
    what: "Python's library for fast maths on large grids of numbers. Almost every data and AI tool is built on top of it.",
    uses: 'Scientific computing, image processing, simulations, finance.',
    href: 'https://numpy.org',
    linkLabel: 'numpy.org',
  },
  Pandas: {
    what: 'A Python library for working with tables of data: a programmable spreadsheet that can handle millions of rows.',
    uses: 'Cleaning data, reports and dashboards, preparing data to train models.',
    href: 'https://pandas.pydata.org',
    linkLabel: 'pandas.pydata.org',
  },
  Jupyter: {
    what: 'Interactive notebooks that mix code, results, charts and notes in one document, so experiments are easy to run, explain and share.',
    uses: 'Exploring data, teaching, research write-ups, quick experiments.',
    href: 'https://jupyter.org',
    linkLabel: 'jupyter.org',
  },
  Docker: {
    what: 'Packages an app with everything it needs into a container, so it runs the same way on any laptop or server.',
    uses: 'Deploying web apps and AI models, reproducible research, consistent team setups.',
    href: 'https://www.docker.com',
    linkLabel: 'docker.com',
  },
  GCP: {
    what: "Google Cloud Platform: Google's servers, storage and AI services you rent on demand, including Vertex AI for running AI models.",
    uses: 'Hosting apps, training models, storing and analysing data at scale.',
    href: 'https://cloud.google.com',
    linkLabel: 'cloud.google.com',
  },
  AWS: {
    what: 'Amazon Web Services, the largest cloud platform: computers, storage, databases and AI services you rent on demand.',
    uses: 'Hosting websites and apps, data storage, running AI models at scale.',
    href: 'https://aws.amazon.com',
    linkLabel: 'aws.amazon.com',
  },
  Azure: {
    what: "Microsoft's cloud platform, widely used by large businesses, with hosted AI models among its services.",
    uses: 'Company apps and data, enterprise AI tools, hosting and storage.',
    href: 'https://azure.microsoft.com',
    linkLabel: 'azure.microsoft.com',
  },
  Vercel: {
    what: "A platform that puts websites online. Push new code and it's built, published and served quickly around the world.",
    uses: 'Websites, web apps, online stores, AI-powered sites.',
    href: 'https://vercel.com',
    linkLabel: 'vercel.com',
  },
  Cloudflare: {
    what: 'A global network that sits in front of websites to make them fast and secure. Its servers in hundreds of cities can also run code and AI models close to visitors.',
    uses: 'Speeding up and protecting websites, hosting, running AI models near users.',
    href: 'https://www.cloudflare.com',
    linkLabel: 'cloudflare.com',
  },
  OpenAI: {
    what: 'The company behind ChatGPT. Developers use its API to build its GPT models into their own apps.',
    uses: 'Chatbots, writing and coding assistants, search, pulling data out of documents.',
    href: 'https://openai.com',
    linkLabel: 'openai.com',
  },
  Anthropic: {
    what: 'The AI company behind Claude. Developers use its API to build Claude into their own apps and agents.',
    uses: 'Assistants, coding agents, document analysis, customer support.',
    href: 'https://www.anthropic.com',
    linkLabel: 'anthropic.com',
  },
  'Vertex AI': {
    what: "Google Cloud's platform for building with AI: it trains, hosts and runs models, including Google's Gemini.",
    uses: 'Adding AI features to apps, training custom models, serving models at scale.',
    href: 'https://cloud.google.com/vertex-ai',
    linkLabel: 'cloud.google.com/vertex-ai',
  },
  Supabase: {
    what: 'An open-source back end in a box: a database, user logins, file storage and an API, ready to use without running your own servers.',
    uses: 'Sign-ups and logins, app data, file uploads, real-time features.',
    href: 'https://supabase.com',
    linkLabel: 'supabase.com',
  },
};
