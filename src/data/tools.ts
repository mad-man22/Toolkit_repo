import type { CategoryDefinition, CategorySlug, ToolDefinition } from '@/types/tools';

export const CATEGORIES: CategoryDefinition[] = [
  {
    slug: 'formfit',
    name: 'FormFit',
    tagline: 'Image & document preparation without bloat',
    description:
      'Compress photos, resize dimensions, convert formats, and prepare passport or signature images directly inside your browser.',
    href: '/formfit',
    badgeText: 'Image & Document Tools',
    accentLabel: '4 live · 2 coming soon',
    seoTitle: 'FormFit — Free Image & Document Tools | ToolNest',
    seoDescription:
      'Compress photos, resize images, prepare signatures, and convert image formats privately in your browser with FormFit by ToolNest.',
    useCases: [
      'Shrinking high-resolution phone photos for faster uploads and websites',
      'Meeting strict KB and pixel limits on application, visa, and exam portals',
      'Converting between JPEG, PNG, and WebP without installing desktop software',
    ],
  },
  {
    slug: 'creatorkit',
    name: 'CreatorKit',
    tagline: 'Platform-accurate sizing for creators and teams',
    description:
      'Resize and preview graphics for Instagram, YouTube, and LinkedIn with clean safe-zone guides and zero watermarks.',
    href: '/creatorkit',
    badgeText: 'Social Media Tools',
    accentLabel: '4 live · 1 coming soon',
    seoTitle: 'CreatorKit — Free Social Media Image Tools | ToolNest',
    seoDescription:
      'Resize Instagram posts, YouTube thumbnails, YouTube banners, and LinkedIn headers with accurate aspect ratios in your browser.',
    useCases: [
      'Formatting crisp 1280×720 YouTube thumbnails under the 2 MB upload limit',
      'Checking YouTube and LinkedIn banner safe zones across desktop and mobile',
      'Adapting one master visual into Instagram feed, portrait, and story ratios',
    ],
  },
  {
    slug: 'pdfpocket',
    name: 'PDFPocket',
    tagline: 'Everyday PDF tasks kept private on your device',
    description:
      'Merge, split, compress, rotate, extract pages, and convert between JPG and PDF locally without uploading sensitive documents.',
    href: '/pdfpocket',
    badgeText: 'PDF Tools',
    accentLabel: 'All 7 tools live',
    seoTitle: 'PDFPocket — Private Browser-Based PDF Tools | ToolNest',
    seoDescription:
      'Merge, split, compress, rotate, and convert PDFs locally in your browser without uploading private files to remote servers.',
    useCases: [
      'Combining invoices, ID scans, or application forms into one clean PDF',
      'Extracting specific pages or splitting multi-page packets offline',
      'Converting JPG photos and scanned receipts into portable PDF documents',
    ],
  },
];

export const TOOLS: ToolDefinition[] = [
  // FormFit
  {
    id: 'photo-compressor',
    slug: 'photo-compressor',
    name: 'Photo Compressor',
    shortDescription:
      'Reduce JPEG, WebP, and PNG file sizes locally with quality or target-KB controls and instant before/after previews.',
    category: 'formfit',
    status: 'live',
    href: '/formfit/photo-compressor',
    popular: true,
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: [
      'photo compressor',
      'compress image',
      'reduce image size',
      'shrink photo kb',
      'jpeg compressor',
      'webp optimizer',
    ],
    iconName: 'minimize',
    seoTitle: 'Free Photo Compressor — Reduce Image Size Locally | ToolNest',
    seoDescription:
      'Compress JPEG, WebP, and PNG photos directly in your browser. Set custom quality or target KB size, batch process up to 20 images, and download privately.',
    introParagraphs: [
      'Large camera photos slow down websites, trigger portal upload errors, and eat up storage. ToolNest Photo Compressor shrinks your images right inside your browser using the HTML5 Canvas engine, so your photos never leave your device.',
      'Choose a straightforward quality percentage or switch to Target File Size (KB) mode when a job application, government portal, or CMS enforces an exact maximum file size. You can also cap maximum pixel dimensions and convert outputs to modern WebP or standard JPEG.',
    ],
    steps: [
      {
        title: 'Add one or more photos',
        description:
          'Drag and drop JPEG, PNG, or WebP files into the upload zone, or pick up to 20 images from your device.',
      },
      {
        title: 'Choose quality or target KB',
        description:
          'Adjust the quality slider, set a target file size in kilobytes, or optionally cap the maximum width/height.',
      },
      {
        title: 'Inspect the real output',
        description:
          'Review the before-and-after file sizes, percentage saved, dimensions, and visual preview before downloading.',
      },
      {
        title: 'Download privately',
        description:
          'Save individual compressed photos or download the entire batch as a single ZIP archive.',
      },
    ],
    faqs: [
      {
        question: 'Are my photos uploaded to a server?',
        answer:
          'No. All decoding, resizing, and re-encoding run locally inside your browser using the Canvas API. Your files never touch external servers.',
      },
      {
        question: 'Why did my PNG stay roughly the same size?',
        answer:
          'Standard PNG compression is lossless. To achieve major size reductions on photographic PNGs, switch the output format to WebP or JPEG, or lower the max dimension.',
      },
      {
        question: 'Does compression strip EXIF metadata like GPS location?',
        answer:
          'Yes. Re-encoding an image through the browser Canvas drops embedded EXIF camera metadata and location tags by default.',
      },
      {
        question: 'Can I compress multiple photos at once?',
        answer:
          'Yes. You can drop up to 20 images (up to 50 MB each) in a single batch and download them individually or together as a ZIP file.',
      },
    ],
    relatedToolIds: [
      'image-dimension-resizer',
      'image-format-converter',
      'signature-resizer',
      'passport-photo-maker',
    ],
  },
  {
    id: 'signature-resizer',
    slug: 'signature-resizer',
    name: 'Signature Resizer',
    shortDescription:
      'Clean up paper backgrounds, auto-crop margins, and resize handwritten signatures to exact pixel and KB limits.',
    category: 'formfit',
    status: 'live',
    href: '/formfit/signature-resizer',
    popular: true,
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['signature resizer', 'resize signature', 'exam form signature', 'signature kb'],
    iconName: 'pen-tool',
    seoTitle: 'Signature Resizer — Resize & Clean Signatures Locally | ToolNest',
    seoDescription:
      'Resize handwritten signatures to exact width, height, and KB limits for government, exam, and job forms. Auto-crop margins and clean paper background in your browser.',
    introParagraphs: [
      'Application portals, exam registrations, and bank KYC forms frequently require handwritten signatures in strict pixel dimensions (such as 140×60 or 300×100 pixels) and tiny file sizes under 20 KB or 50 KB.',
      'ToolNest Signature Resizer runs locally in your browser: it can automatically trim blank margins, clean uneven phone-camera paper lighting into crisp dark ink on pure white (or transparent PNG), and fit your signature into exact dimensions without stretching.',
    ],
    steps: [
      {
        title: 'Upload your signature photo or scan',
        description:
          'Drop a JPEG, PNG, or WebP photo of your signature written on plain white paper.',
      },
      {
        title: 'Set exact pixel dimensions and max KB',
        description:
          'Pick a portal preset (like 140×60 or 300×100) or enter custom pixel dimensions and an optional max file size in KB.',
      },
      {
        title: 'Clean ink & trim margins',
        description:
          'Enable Clean Black Ink and Auto-Crop Margins to remove gray shadows and fit your signature neatly inside the frame.',
      },
      {
        title: 'Preview and download',
        description:
          'Verify the exact dimensions and byte size in the live preview before downloading your ready-to-upload file.',
      },
    ],
    faqs: [
      {
        question: 'Will my signature be stretched or distorted?',
        answer:
          'No. Your cropped signature is scaled proportionally to fit cleanly inside the target canvas with balanced padding.',
      },
      {
        question: 'Is my signature uploaded anywhere?',
        answer:
          'Never. Handwritten signatures are personal biometric/identity artifacts, so every pixel operation runs strictly inside your own browser.',
      },
      {
        question: 'Can I make the signature background transparent?',
        answer:
          'Yes. Choose PNG as the output format and enable Transparent Background to place your clean ink over PDFs or documents.',
      },
    ],
    relatedToolIds: [
      'photo-compressor',
      'image-dimension-resizer',
      'image-format-converter',
      'passport-photo-maker',
    ],
  },
  {
    id: 'passport-photo-maker',
    slug: 'passport-photo-maker',
    name: 'Passport-Size Photo Maker',
    shortDescription:
      'Crop portraits to official passport and visa aspect ratios with printable sheet layouts.',
    category: 'formfit',
    status: 'coming-soon',
    href: '/formfit#passport-photo-maker',
    keywords: ['passport photo', 'visa photo', '2x2 photo', '35x45mm photo'],
    iconName: 'id-card',
  },
  {
    id: 'image-dimension-resizer',
    slug: 'image-dimension-resizer',
    name: 'Image Dimension Resizer',
    shortDescription:
      'Scale images by exact width, height, or percentage while preserving aspect ratio, cropping, or padding cleanly.',
    category: 'formfit',
    status: 'live',
    href: '/formfit/image-dimension-resizer',
    popular: true,
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['resize image', 'image dimensions', 'pixel resizer', 'scale photo'],
    iconName: 'maximize',
    seoTitle: 'Image Dimension Resizer — Resize Photos by Pixels or % | ToolNest',
    seoDescription:
      'Resize JPEG, PNG, and WebP images to exact pixel dimensions or percentage scales directly in your browser with aspect-ratio lock and batch ZIP downloads.',
    introParagraphs: [
      'Whether you need an exact 1920×1080 hero banner, a square 1080×1080 product thumbnail, or a quick 50% scale-down for a batch of screenshots, ToolNest Image Dimension Resizer handles it right inside your browser.',
      'Lock the aspect ratio to scale cleanly from width, or unlock it to choose between Fit (pad), Cover (center crop), or Stretch modes—with instant before/after inspection and multi-file ZIP downloads.',
    ],
    steps: [
      {
        title: 'Select or drop your images',
        description:
          'Add up to 20 JPEG, PNG, or WebP images at once directly from your phone or computer.',
      },
      {
        title: 'Choose pixels or percentage',
        description:
          'Pick a quick size preset, enter exact width and height in pixels, or scale everything by a percentage.',
      },
      {
        title: 'Pick aspect handling & format',
        description:
          'Keep aspect ratio locked or select Cover/Contain fit modes, and choose your preferred output format and quality.',
      },
      {
        title: 'Preview and save',
        description:
          'Check the output pixel dimensions and file size, then download individual files or the full ZIP archive.',
      },
    ],
    faqs: [
      {
        question: 'What is the difference between Contain and Cover when aspect lock is off?',
        answer:
          'Contain fits the entire original image inside the new frame without cropping, adding background padding if needed. Cover fills the entire frame by center-cropping the edges.',
      },
      {
        question: 'Can I resize multiple images of different sizes at once?',
        answer:
          'Yes. Percentage mode scales each image proportionally from its own dimensions, while Pixel mode applies your target width (and proportional height when aspect lock is enabled).',
      },
      {
        question: 'Does this tool upload images to the cloud?',
        answer:
          'No. All resizing runs locally via the HTML5 Canvas API on your device.',
      },
    ],
    relatedToolIds: [
      'photo-compressor',
      'signature-resizer',
      'image-format-converter',
      'passport-photo-maker',
    ],
  },
  {
    id: 'image-format-converter',
    slug: 'image-format-converter',
    name: 'Image Format Converter',
    shortDescription:
      'Convert images between PNG, JPEG, WebP, GIF, BMP, AVIF, and SVG locally with transparent background fill options.',
    category: 'formfit',
    status: 'live',
    href: '/formfit/image-format-converter',
    popular: true,
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['image converter', 'png to jpg', 'webp to jpg', 'jpg to webp'],
    iconName: 'repeat',
    seoTitle: 'Image Format Converter — Convert PNG, JPG & WebP Locally | ToolNest',
    seoDescription:
      'Convert PNG, WebP, JPEG, SVG, GIF, AVIF, and BMP images to JPEG, PNG, or WebP in your browser. Choose background fill colors for transparency and download as ZIP.',
    introParagraphs: [
      'Different websites, portals, and design tools demand different image formats—some reject modern WebP or AVIF files and insist on standard JPEG, while others need lossless PNG or lightweight WebP.',
      'ToolNest Image Format Converter decodes your image right in your browser and exports clean PNG, JPEG, or WebP files. When converting transparent PNG, WebP, or SVG graphics to JPEG, you can choose the exact background fill color instead of getting an unexpected black background.',
    ],
    steps: [
      {
        title: 'Drop images to convert',
        description:
          'Add PNG, JPEG, WebP, SVG, GIF, BMP, or AVIF images (up to 20 files per batch).',
      },
      {
        title: 'Select target format',
        description:
          'Choose JPEG (.jpg), WebP (.webp), or PNG (.png) as your output format.',
      },
      {
        title: 'Adjust quality or transparency fill',
        description:
          'Set output quality for JPEG/WebP, and pick a background color if converting transparent graphics to JPEG.',
      },
      {
        title: 'Download converted files',
        description:
          'Compare source vs converted sizes and download files individually or together as a ZIP archive.',
      },
    ],
    faqs: [
      {
        question: 'Why does converting PNG to JPEG require a background color?',
        answer:
          'JPEG does not support transparency (alpha channels). Choosing a clean fill color—white by default—prevents transparent pixels from turning solid black.',
      },
      {
        question: 'Are animated GIFs preserved as animations?',
        answer:
          'Browser Canvas conversion exports a single static frame when converting from GIF to PNG, JPEG, or WebP, and ToolNest notifies you whenever a GIF input is converted.',
      },
      {
        question: 'Are my files kept private during conversion?',
        answer:
          'Yes. Every conversion happens completely inside your browser memory with zero remote uploads.',
      },
    ],
    relatedToolIds: [
      'photo-compressor',
      'image-dimension-resizer',
      'signature-resizer',
      'passport-photo-maker',
    ],
  },
  {
    id: 'background-remover',
    slug: 'background-remover',
    name: 'Background Remover',
    shortDescription:
      'Planned client-side subject isolation tool once a reliable zero-cost browser model bundle is verified.',
    category: 'formfit',
    status: 'coming-soon',
    href: '/formfit#background-remover',
    keywords: ['remove background', 'transparent png', 'cutout'],
    iconName: 'eraser',
  },

  // CreatorKit
  {
    id: 'instagram-resizer',
    slug: 'instagram-resizer',
    name: 'Instagram Post & Story Resizer',
    shortDescription:
      'Fit photos into 1:1 square, 4:5 portrait, 1.91:1 landscape, and 9:16 story frames with blurred or solid borders.',
    category: 'creatorkit',
    status: 'live',
    href: '/creatorkit/instagram-resizer',
    popular: true,
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['instagram resizer', '4:5 crop', 'instagram story size', 'social resize'],
    iconName: 'instagram',
    seoTitle: 'Instagram Post & Story Resizer — 1:1, 4:5 & 9:16 | ToolNest',
    seoDescription:
      'Resize photos for Instagram feed posts (1080×1080, 1080×1350) and Stories/Reels (1080×1920) locally in your browser with blur fill and safe-zone guides.',
    introParagraphs: [
      'Uploading wide photos directly to Instagram often results in awkward automatic cropping—especially for 4:5 portrait posts or 9:16 Stories. ToolNest Instagram Resizer lets you frame any photo to Instagram’s exact pixel dimensions inside your browser.',
      'Choose Fill/Crop with zoom and focal positioning, or keep the full shot intact using Blur Fill or Solid Fill borders—with toggleable Story UI safe-zone guides so captions and faces are never covered.',
    ],
    steps: [
      {
        title: 'Drop your photo',
        description: 'Upload any JPEG, PNG, or WebP photo from your phone or computer.',
      },
      {
        title: 'Pick an Instagram format',
        description: 'Switch between 1:1 Square, 4:5 Portrait, 1.91:1 Landscape, or 9:16 Story/Reel.',
      },
      {
        title: 'Frame with crop or blur fill',
        description: 'Adjust zoom, horizontal/vertical alignment, or switch to Blur Fill so nothing is cropped out.',
      },
      {
        title: 'Download cleanly',
        description: 'Export crisp 1080px-wide images with zero watermarks.',
      },
    ],
    faqs: [
      {
        question: 'Are safe-zone guide lines included in my downloaded photo?',
        answer:
          'No. Safe-zone overlays are strictly visual guides in the preview stage and are never drawn into the exported image.',
      },
      {
        question: 'Which Instagram aspect ratio gets the most feed space?',
        answer:
          'The 4:5 Portrait format (1080×1350) occupies the tallest vertical space in the Instagram mobile feed without cropping.',
      },
    ],
    relatedToolIds: [
      'youtube-thumbnail-maker',
      'youtube-banner-resizer',
      'linkedin-banner-maker',
      'social-image-previewer',
    ],
  },
  {
    id: 'youtube-thumbnail-maker',
    slug: 'youtube-thumbnail-maker',
    name: 'YouTube Thumbnail Maker',
    shortDescription:
      'Create crisp 1280×720 HD thumbnails under 2 MB with optional headline text and timestamp safe-zone guides.',
    category: 'creatorkit',
    status: 'live',
    href: '/creatorkit/youtube-thumbnail-maker',
    popular: true,
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['youtube thumbnail', '1280x720', 'thumbnail resizer'],
    iconName: 'youtube',
    seoTitle: 'YouTube Thumbnail Maker — 1280×720 Under 2 MB | ToolNest',
    seoDescription:
      'Build 1280×720 YouTube thumbnails under the 2 MB upload limit directly in your browser with headline overlay options and timestamp safe-zone guides.',
    introParagraphs: [
      'YouTube requires custom thumbnails to be 1280×720 pixels (16:9) and strictly under 2 MB. ToolNest YouTube Thumbnail Maker sizes your image to exact HD dimensions and automatically optimizes file size when needed so YouTube never rejects your upload.',
      'You can also add an optional bold headline overlay with high-contrast gradient scrims and toggle the bottom-right video duration preview badge so key text never gets hidden behind the timestamp.',
    ],
    steps: [
      {
        title: 'Upload a screenshot or photo',
        description: 'Drop any JPEG, PNG, or WebP frame into the editor.',
      },
      {
        title: 'Frame your subject',
        description: 'Use zoom and position sliders to highlight the focal point inside the 16:9 canvas.',
      },
      {
        title: 'Add optional headline text',
        description: 'Type a short hook and verify it stays clear of the bottom-right timestamp indicator.',
      },
      {
        title: 'Download under 2 MB',
        description: 'Save your ready-to-upload 1280×720 JPEG, WebP, or PNG thumbnail.',
      },
    ],
    faqs: [
      {
        question: 'Does this enforce YouTube’s 2 MB thumbnail limit?',
        answer:
          'Yes. With the 2 MB upload limit option enabled, ToolNest automatically tunes export quality if your image exceeds 2000 KB.',
      },
      {
        question: 'Are my video frames uploaded anywhere?',
        answer:
          'No. Everything renders inside your browser Canvas with zero server uploads.',
      },
    ],
    relatedToolIds: [
      'youtube-banner-resizer',
      'instagram-resizer',
      'linkedin-banner-maker',
      'social-image-previewer',
    ],
  },
  {
    id: 'youtube-banner-resizer',
    slug: 'youtube-banner-resizer',
    name: 'YouTube Banner Resizer',
    shortDescription:
      'Align channel art to 2560×1440 with desktop, tablet, and mobile safe-area guides.',
    category: 'creatorkit',
    status: 'live',
    href: '/creatorkit/youtube-banner-resizer',
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['youtube banner', 'channel art', '2560x1440'],
    iconName: 'layout',
    seoTitle: 'YouTube Banner Resizer — 2560×1440 Safe-Zone Guide | ToolNest',
    seoDescription:
      'Resize YouTube channel art to 2560×1440 locally in your browser with the 1546×423 mobile safe-zone guide and blurred or solid background fill.',
    introParagraphs: [
      'YouTube displays the same 2560×1440 channel banner completely differently on TVs, desktop monitors, and phones. Only the center 1546×423 area is guaranteed to show across all devices.',
      'ToolNest YouTube Banner Resizer previews the exact all-device safe area and desktop band over your artwork so you can scale, pan, or pad your banner with confidence before uploading to YouTube Studio.',
    ],
    steps: [
      {
        title: 'Upload your banner graphic or photo',
        description: 'Drop any wide or square image into the workspace.',
      },
      {
        title: 'Check the 1546×423 safe area',
        description: 'Keep your channel name, logo, and tagline inside the center dashed green box.',
      },
      {
        title: 'Adjust zoom or Blur Fill',
        description: 'Choose Fill/Crop or Blur Fill if your image is narrower than 16:9.',
      },
      {
        title: 'Export 2560×1440 channel art',
        description: 'Download your clean banner without any overlay lines baked in.',
      },
    ],
    faqs: [
      {
        question: 'Why does YouTube ask for 2560×1440 when desktop only shows a narrow strip?',
        answer:
          'YouTube uses the full 2560×1440 canvas on smart TVs while cropping vertically on desktop and horizontally on mobile.',
      },
    ],
    relatedToolIds: [
      'youtube-thumbnail-maker',
      'linkedin-banner-maker',
      'instagram-resizer',
      'social-image-previewer',
    ],
  },
  {
    id: 'linkedin-banner-maker',
    slug: 'linkedin-banner-maker',
    name: 'LinkedIn Banner Maker',
    shortDescription:
      'Format 1584×396 personal headers and 1128×191 company covers with profile avatar overlap guides.',
    category: 'creatorkit',
    status: 'live',
    href: '/creatorkit/linkedin-banner-maker',
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['linkedin banner', '1584x396', 'linkedin cover'],
    iconName: 'briefcase',
    seoTitle: 'LinkedIn Banner Maker — 1584×396 Profile & Company Cover | ToolNest',
    seoDescription:
      'Create 1584×396 LinkedIn profile banners and 1128×191 company page covers in your browser with profile avatar safe-zone guides.',
    introParagraphs: [
      'LinkedIn personal profile headers use an ultra-wide 4:1 ratio (1584×396 px), and your circular profile picture overlaps the bottom-left corner on desktop and mobile.',
      'ToolNest LinkedIn Banner Maker frames your photo or design to exact LinkedIn dimensions and displays the bottom-left avatar overlap zone so your branding stays clean and legible.',
    ],
    steps: [
      {
        title: 'Select Personal or Company banner',
        description: 'Choose 1584×396 for personal profiles or 1128×191 for company pages.',
      },
      {
        title: 'Upload your background image',
        description: 'Drop any high-resolution photo or header graphic.',
      },
      {
        title: 'Position clear of the avatar zone',
        description: 'Use zoom and vertical/horizontal sliders while checking the bottom-left safe-zone marker.',
      },
      {
        title: 'Download your LinkedIn header',
        description: 'Save as JPEG, WebP, or PNG with zero watermarks.',
      },
    ],
    faqs: [
      {
        question: 'What size is a LinkedIn personal background banner?',
        answer: 'LinkedIn recommends 1584 × 396 pixels (4:1 aspect ratio) for personal profile headers.',
      },
    ],
    relatedToolIds: [
      'youtube-banner-resizer',
      'instagram-resizer',
      'youtube-thumbnail-maker',
      'social-image-previewer',
    ],
  },
  {
    id: 'social-image-previewer',
    slug: 'social-image-previewer',
    name: 'Social Media Image Previewer',
    shortDescription:
      'Preview how your image crops across feed cards, link previews, and mobile viewports before posting.',
    category: 'creatorkit',
    status: 'coming-soon',
    href: '/creatorkit#social-image-previewer',
    keywords: ['social preview', 'og image preview', 'feed crop preview'],
    iconName: 'eye',
  },

  // PDFPocket
  {
    id: 'merge-pdfs',
    slug: 'merge-pdfs',
    name: 'Merge PDFs',
    shortDescription:
      'Combine multiple PDF documents in custom order directly inside your browser.',
    category: 'pdfpocket',
    status: 'live',
    href: '/pdfpocket/merge-pdfs',
    popular: true,
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['merge pdf', 'combine pdf', 'join pdf files'],
    iconName: 'files',
    seoTitle: 'Merge PDFs Online Free — Private Browser PDF Combiner | ToolNest',
    seoDescription:
      'Combine multiple PDF documents into one clean file directly inside your browser using pdf-lib. Reorder files and merge locally with zero server uploads.',
    introParagraphs: [
      'Need to combine resumes, cover letters, receipts, or scanned ID documents into a single PDF packet? ToolNest Merge PDFs runs completely inside your browser using `pdf-lib`, so sensitive documents never leave your device.',
      'Add two or more PDFs, inspect each file’s page count, adjust the exact order with one click, and download a single merged PDF immediately.',
    ],
    steps: [
      {
        title: 'Add two or more PDF files',
        description: 'Drag and drop up to 20 PDF documents into the upload zone.',
      },
      {
        title: 'Arrange document order',
        description: 'Use the up/down controls to set the exact sequence of files.',
      },
      {
        title: 'Merge locally',
        description: 'Click Merge PDFs to assemble all pages right in your browser memory.',
      },
      {
        title: 'Download your merged PDF',
        description: 'Save the combined PDF file with zero watermarks or page limits.',
      },
    ],
    faqs: [
      {
        question: 'Are my PDFs uploaded to a server to be merged?',
        answer:
          'No. ToolNest uses client-side `pdf-lib` JavaScript execution inside your browser, keeping private contracts, tax files, and scans strictly on your device.',
      },
      {
        question: 'Does it work with password-protected PDFs?',
        answer:
          'Encrypted PDFs cannot be combined without unlocking first; ToolNest clearly alerts you if a selected file is password-protected.',
      },
    ],
    relatedToolIds: ['split-pdfs', 'rotate-pdf-pages', 'jpg-to-pdf', 'extract-pdf-pages'],
  },
  {
    id: 'split-pdfs',
    slug: 'split-pdfs',
    name: 'Split PDFs',
    shortDescription:
      'Break a multi-page PDF into separate files by page ranges or fixed page intervals.',
    category: 'pdfpocket',
    status: 'live',
    href: '/pdfpocket/split-pdfs',
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['split pdf', 'separate pdf pages', 'divide pdf'],
    iconName: 'scissors',
    seoTitle: 'Split PDFs Online Free — Separate PDF Pages Locally | ToolNest',
    seoDescription:
      'Split a PDF by custom page ranges or every N pages directly inside your browser. Preview pages and download individual PDFs or a ZIP archive.',
    introParagraphs: [
      'Separate large multi-page PDF packets into clean, focused files without uploading confidential records to third-party servers.',
      'Preview page thumbnails right in your browser, split by custom comma-separated ranges (like `1-3, 4, 5-8`) or every N pages, and download individual parts or the entire bundle as a ZIP.',
    ],
    steps: [
      {
        title: 'Open a PDF document',
        description: 'Drop any unencrypted PDF file into the dropzone to inspect its pages.',
      },
      {
        title: 'Choose custom ranges or every N pages',
        description: 'Enter comma-separated page ranges or split automatically at a fixed page interval.',
      },
      {
        title: 'Split locally in browser',
        description: 'Click Split PDF to generate separate PDF files in memory.',
      },
      {
        title: 'Download individually or as ZIP',
        description: 'Save specific parts or grab every split PDF in a single ZIP download.',
      },
    ],
    faqs: [
      {
        question: 'Can I burst a 10-page PDF into 10 single-page PDFs?',
        answer: 'Yes. Switch to "Every N pages" mode with 1 page per file and click Split PDF.',
      },
      {
        question: 'Are split files watermarked?',
        answer: 'Never. All output PDFs are clean, standard documents.',
      },
    ],
    relatedToolIds: ['merge-pdfs', 'rotate-pdf-pages', 'jpg-to-pdf', 'extract-pdf-pages'],
  },
  {
    id: 'compress-pdfs',
    slug: 'compress-pdfs',
    name: 'Compress PDFs',
    shortDescription:
      'Shrink heavy scanned or image-rich PDFs locally with DPI presets, JPEG quality control, or lossless structure cleanup.',
    category: 'pdfpocket',
    status: 'live',
    href: '/pdfpocket/compress-pdfs',
    popular: true,
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['compress pdf', 'reduce pdf size', 'shrink pdf'],
    iconName: 'file-down',
    seoTitle: 'Compress PDFs Free — Reduce PDF File Size Locally | ToolNest',
    seoDescription:
      'Compress PDF files directly in your browser. Optimize scanned PDFs with DPI & quality controls or run lossless metadata cleanup without uploading documents.',
    introParagraphs: [
      'Scanned contracts, photographed forms, and image-heavy slide decks often exceed email or portal file limits. ToolNest Compress PDFs shrinks large PDFs inside your browser without sending private files to remote servers.',
      'Choose "Optimize Scanned / Image Pages" to re-encode pages at a balanced DPI and JPEG quality, or pick "Lossless Structure & Metadata Cleanup" to keep vector text selectable while packing PDF streams.',
    ],
    steps: [
      {
        title: 'Select your PDF',
        description: 'Drop any unencrypted PDF document up to 100 MB into the dropzone.',
      },
      {
        title: 'Pick compression method',
        description: 'Use Scanned Page Optimization for big size drops, or Lossless Cleanup for text-first files.',
      },
      {
        title: 'Verify honest byte savings',
        description: 'Inspect the exact before-and-after byte counts and savings percentage before saving.',
      },
    ],
    faqs: [
      {
        question: 'Why did a tiny text-only PDF not get smaller when rasterized?',
        answer:
          'Vector text PDFs are already tiny compared to page images. For text-only PDFs, use Lossless Structure Cleanup—ToolNest always reports exact byte sizes honestly.',
      },
      {
        question: 'Do my PDFs get uploaded to any server?',
        answer: 'No. Rendering and re-packing happen 100% locally via PDF.js and pdf-lib.',
      },
    ],
    relatedToolIds: ['merge-pdfs', 'split-pdfs', 'pdf-to-images', 'extract-pdf-pages'],
  },
  {
    id: 'rotate-pdf-pages',
    slug: 'rotate-pdf-pages',
    name: 'Rotate PDF Pages',
    shortDescription:
      'Fix sideways or upside-down PDF pages individually or across an entire document.',
    category: 'pdfpocket',
    status: 'live',
    href: '/pdfpocket/rotate-pdf-pages',
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['rotate pdf', 'turn pdf page', 'fix pdf orientation'],
    iconName: 'rotate-cw',
    seoTitle: 'Rotate PDF Pages Free — Fix Sideways PDFs Locally | ToolNest',
    seoDescription:
      'Rotate individual PDF pages or an entire document 90° or 180° in your browser with live page previews and zero server uploads.',
    introParagraphs: [
      'Scanned documents and exported reports often end up sideways or upside down. ToolNest Rotate PDF Pages renders live page previews inside your browser so you can turn single pages or the whole file cleanly.',
      'Once every page looks right, click Apply & Build PDF to save a permanently rotated PDF file without losing text selectability or vector sharpness.',
    ],
    steps: [
      {
        title: 'Load your PDF',
        description: 'Select or drop the PDF file whose pages need rotation.',
      },
      {
        title: 'Rotate individual pages or all pages',
        description: 'Use the +90° / -90° buttons on specific pages or rotate the entire document together.',
      },
      {
        title: 'Build and download',
        description: 'Click Apply & Build PDF and download your permanently oriented document.',
      },
    ],
    faqs: [
      {
        question: 'Does rotating PDF pages reduce text or image quality?',
        answer:
          'No. ToolNest updates page rotation metadata cleanly inside the PDF structure without rasterizing or degrading text quality.',
      },
    ],
    relatedToolIds: ['merge-pdfs', 'split-pdfs', 'jpg-to-pdf', 'extract-pdf-pages'],
  },
  {
    id: 'jpg-to-pdf',
    slug: 'jpg-to-pdf',
    name: 'JPG to PDF',
    shortDescription:
      'Package one or multiple JPEG, PNG, or WebP photos into a properly sized A4 or Letter PDF.',
    category: 'pdfpocket',
    status: 'live',
    href: '/pdfpocket/jpg-to-pdf',
    popular: true,
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['jpg to pdf', 'images to pdf', 'photo to pdf'],
    iconName: 'image-plus',
    seoTitle: 'JPG to PDF Converter — Turn Photos into PDF Locally | ToolNest',
    seoDescription:
      'Convert JPEG, PNG, and WebP photos into a multi-page A4, Letter, or fit-to-image PDF inside your browser with reorderable pages.',
    introParagraphs: [
      'Need to turn scanned receipts, homework photos, or ID images into one clean PDF? ToolNest JPG to PDF packages multiple images right inside your browser without uploading your photos anywhere.',
      'Reorder your images before exporting, pick A4, US Letter, or Fit-to-Image page sizes, and choose clean page margins.',
    ],
    steps: [
      {
        title: 'Add your photos',
        description: 'Drop up to 20 JPEG, PNG, or WebP images into the workspace.',
      },
      {
        title: 'Choose page size & margins',
        description: 'Select A4 Portrait/Landscape, US Letter, or Fit-to-Image sizing.',
      },
      {
        title: 'Reorder pages',
        description: 'Move images up or down so pages appear in the exact sequence you want.',
      },
      {
        title: 'Create & download PDF',
        description: 'Build your PDF locally and save it immediately.',
      },
    ],
    faqs: [
      {
        question: 'Can I mix PNG, WebP, and JPEG images in one PDF?',
        answer:
          'Yes. JPEG and PNG images are embedded directly, and WebP images are cleanly converted in-browser before embedding.',
      },
    ],
    relatedToolIds: ['merge-pdfs', 'split-pdfs', 'rotate-pdf-pages', 'pdf-to-images'],
  },
  {
    id: 'pdf-to-images',
    slug: 'pdf-to-images',
    name: 'PDF to Images',
    shortDescription:
      'Render PDF pages into crisp PNG or JPEG images at up to 3× resolution using PDF.js right in your browser.',
    category: 'pdfpocket',
    status: 'live',
    href: '/pdfpocket/pdf-to-images',
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['pdf to jpg', 'pdf to png', 'render pdf pages'],
    iconName: 'images',
    seoTitle: 'PDF to Images — Convert PDF Pages to PNG or JPG Locally | ToolNest',
    seoDescription:
      'Convert PDF pages into high-resolution PNG or JPEG images inside your browser using PDF.js. Export specific page ranges and download all images as a ZIP.',
    introParagraphs: [
      'Need to turn PDF slides, receipts, or certificate pages into shareable PNG or JPEG images? ToolNest PDF to Images renders pages directly inside your browser via PDF.js.',
      'Pick 1× to 3× render resolution, choose sharp PNG or lightweight JPEG output, filter specific page ranges, and download pages individually or as a ZIP archive.',
    ],
    steps: [
      {
        title: 'Load a PDF file',
        description: 'Select or drop your PDF to inspect its total page count.',
      },
      {
        title: 'Pick PNG or JPEG & resolution',
        description: 'Choose 1×–3× scale and optionally enter specific pages (e.g. 1-5).',
      },
      {
        title: 'Preview & download',
        description: 'Review every rendered page thumbnail and save individually or as a ZIP.',
      },
    ],
    faqs: [
      {
        question: 'Which format should I choose: PNG or JPEG?',
        answer: 'Choose PNG for crisp text, diagrams, and slides; choose JPEG for smaller image file sizes.',
      },
    ],
    relatedToolIds: ['jpg-to-pdf', 'split-pdfs', 'extract-pdf-pages', 'compress-pdfs'],
  },
  {
    id: 'extract-pdf-pages',
    slug: 'extract-pdf-pages',
    name: 'Extract PDF Pages',
    shortDescription:
      'Select specific pages visually from a larger PDF and export them as a clean new document.',
    category: 'pdfpocket',
    status: 'live',
    href: '/pdfpocket/extract-pdf-pages',
    recentlyAdded: true,
    addedDate: '2026-12-18',
    keywords: ['extract pdf pages', 'save selected pdf pages'],
    iconName: 'file-output',
    seoTitle: 'Extract PDF Pages Free — Save Selected Pages Locally | ToolNest',
    seoDescription:
      'Visually select pages from any PDF and export them into a clean new PDF locally in your browser with odd/even presets and zero uploads.',
    introParagraphs: [
      'When you only need two pages from a 40-page packet, ToolNest Extract PDF Pages lets you pick exact pages visually or type ranges like `1, 3-5, 8` and save a clean new PDF in seconds.',
      'Use quick All, Odd, or Even selection helpers and verify thumbnails before exporting—all inside your browser.',
    ],
    steps: [
      {
        title: 'Open your PDF',
        description: 'Drop any unencrypted PDF file into the upload box to view page thumbnails.',
      },
      {
        title: 'Click pages or enter ranges',
        description: 'Select individual pages visually or apply comma-separated page numbers.',
      },
      {
        title: 'Extract & download',
        description: 'Click Extract Pages and download your new focused PDF.',
      },
    ],
    faqs: [
      {
        question: 'Does extracting pages modify my original PDF?',
        answer: 'No. Your original file on disk is never altered—ToolNest creates a brand-new PDF containing only your chosen pages.',
      },
    ],
    relatedToolIds: ['split-pdfs', 'merge-pdfs', 'rotate-pdf-pages', 'pdf-to-images'],
  },
];

export function getCategoryBySlug(slug: CategorySlug): CategoryDefinition {
  const category = CATEGORIES.find((item) => item.slug === slug);
  if (!category) {
    throw new Error(`Unknown category slug: ${slug}`);
  }
  return category;
}

export function getToolsByCategory(slug: CategorySlug): ToolDefinition[] {
  return TOOLS.filter((tool) => tool.category === slug);
}

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.id === id);
}

export function getPopularTools(): ToolDefinition[] {
  return TOOLS.filter((tool) => tool.popular);
}

export function getRecentlyAddedTools(): ToolDefinition[] {
  return TOOLS.filter((tool) => tool.recentlyAdded);
}

export function getLiveToolCount(): number {
  return TOOLS.filter((tool) => tool.status === 'live').length;
}
