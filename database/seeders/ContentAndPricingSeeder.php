<?php

namespace Database\Seeders;

use App\Models\Content;
use App\Models\ContentType;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServiceCategoryType;
use App\Models\ServicePricing;
use App\Models\Setting;
use Illuminate\Database\Seeder;

class ContentAndPricingSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Service Category Types
        $traderType = ServiceCategoryType::updateOrCreate(
            ['slug' => 'trader'],
            [
                'name' => 'Money Mantra',
                'description' => 'Active trading strategies, momentum intraday & derivatives',
                'status' => 'active',
                'sort_order' => 1,
            ]
        );

        $investorType = ServiceCategoryType::updateOrCreate(
            ['slug' => 'investor'],
            [
                'name' => 'Express Services',
                'description' => 'Long-term equity research and wealth advisory',
                'status' => 'active',
                'sort_order' => 2,
            ]
        );

        // Link existing service categories to types
        ServiceCategory::where('slug', 'trader')->update(['service_category_type_id' => $traderType->id]);
        ServiceCategory::where('slug', 'investor')->update(['service_category_type_id' => $investorType->id]);

        // 2. Service Pricings
        $pricingMatrix = [
            'delite-stock-cash' => [
                ['duration' => 'Consultation charge', 'price' => 5100.00, 'price_display' => 'Rs. 5,100', 'sort_order' => 1],
                ['duration' => 'Half Yearly', 'price' => 85000.00, 'price_display' => 'Rs. 85,000 + 18% GST', 'sort_order' => 2],
                ['duration' => 'Yearly', 'price' => 150000.00, 'price_display' => 'Rs. 150,000 + 18% GST', 'sort_order' => 3],
            ],
            'delite-stock-option' => [
                ['duration' => 'Consultation charge', 'price' => 5100.00, 'price_display' => 'Rs. 5,100', 'sort_order' => 1],
                ['duration' => 'Half Yearly', 'price' => 80000.00, 'price_display' => 'Rs. 80,000 + 18% GST', 'sort_order' => 2],
                ['duration' => 'Yearly', 'price' => 150000.00, 'price_display' => 'Rs. 150,000 + 18% GST', 'sort_order' => 3],
            ],
            'delite-stock-future' => [
                ['duration' => 'Consultation charge', 'price' => 5100.00, 'price_display' => 'Rs. 5,100', 'sort_order' => 1],
                ['duration' => 'Half Yearly', 'price' => 90000.00, 'price_display' => 'Rs. 90,000 + 18% GST', 'sort_order' => 2],
                ['duration' => 'Yearly', 'price' => 150000.00, 'price_display' => 'Rs. 150,000 + 18% GST', 'sort_order' => 3],
            ],
            'delite-index-future' => [
                ['duration' => 'Consultation charge', 'price' => 5100.00, 'price_display' => 'Rs. 5,100', 'sort_order' => 1],
                ['duration' => 'Half Yearly', 'price' => 90000.00, 'price_display' => 'Rs. 90,000 + 18% GST', 'sort_order' => 2],
                ['duration' => 'Yearly', 'price' => 150000.00, 'price_display' => 'Rs. 150,000 + 18% GST', 'sort_order' => 3],
            ],
            'delite-index-option' => [
                ['duration' => 'Consultation charge', 'price' => 5100.00, 'price_display' => 'Rs. 5,100', 'sort_order' => 1],
                ['duration' => 'Half Yearly', 'price' => 85000.00, 'price_display' => 'Rs. 85,000 + 18% GST', 'sort_order' => 2],
                ['duration' => 'Yearly', 'price' => 150000.00, 'price_display' => 'Rs. 150,000 + 18% GST', 'sort_order' => 3],
            ],
            'delite-long-term-equity' => [
                ['duration' => 'Consultation charge', 'price' => 5100.00, 'price_display' => 'Rs. 5,100', 'sort_order' => 1],
                ['duration' => 'Half Yearly', 'price' => 75000.00, 'price_display' => 'Rs. 75,000 + 18% GST', 'sort_order' => 2],
                ['duration' => 'Yearly', 'price' => 135000.00, 'price_display' => 'Rs. 135,000 + 18% GST', 'sort_order' => 3],
            ],
            'delite-portfolio-advisory' => [
                ['duration' => 'Consultation charge', 'price' => 5100.00, 'price_display' => 'Rs. 5,100', 'sort_order' => 1],
                ['duration' => 'Half Yearly', 'price' => 85000.00, 'price_display' => 'Rs. 85,000 + 18% GST', 'sort_order' => 2],
                ['duration' => 'Yearly', 'price' => 150000.00, 'price_display' => 'Rs. 150,000 + 18% GST', 'sort_order' => 3],
            ],
            'delite-hni-wealth-research' => [
                ['duration' => 'Consultation charge', 'price' => 10000.00, 'price_display' => 'Rs. 10,000', 'sort_order' => 1],
                ['duration' => 'Half Yearly', 'price' => 125000.00, 'price_display' => 'Rs. 125,000 + 18% GST', 'sort_order' => 2],
                ['duration' => 'Yearly', 'price' => 225000.00, 'price_display' => 'Rs. 225,000 + 18% GST', 'sort_order' => 3],
            ],
        ];

        foreach ($pricingMatrix as $serviceSlug => $plans) {
            $service = Service::where('slug', $serviceSlug)->first();
            if (! $service) {
                continue;
            }
            foreach ($plans as $plan) {
                ServicePricing::updateOrCreate(
                    [
                        'service_id' => $service->id,
                        'duration' => $plan['duration'],
                    ],
                    [
                        'price' => $plan['price'],
                        'price_display' => $plan['price_display'],
                        'gst_applicable' => true,
                        'sort_order' => $plan['sort_order'],
                        'status' => 'active',
                    ]
                );
            }
        }

        // 3. Content Types
        $contentTypes = [
            ['name' => 'Home Page', 'slug' => 'home', 'description' => 'Homepage hero, statistics, about band, insights, and testimonials', 'sort_order' => 1],
            ['name' => 'About Us', 'slug' => 'about', 'description' => 'Corporate history, mission, vision, leadership, credentials', 'sort_order' => 2],
            ['name' => 'Services Page', 'slug' => 'services', 'description' => 'Service overview headers and strategic disclosures', 'sort_order' => 3],
            ['name' => 'Pricing & Plans', 'slug' => 'pricing', 'description' => 'Pricing overview headers, guarantees, and terms', 'sort_order' => 4],
            ['name' => 'Contact Us', 'slug' => 'contact', 'description' => 'Contact page headings, support notes, office location headers', 'sort_order' => 5],
        ];

        $createdTypes = [];
        foreach ($contentTypes as $type) {
            $createdTypes[$type['slug']] = ContentType::updateOrCreate(
                ['slug' => $type['slug']],
                [
                    'name' => $type['name'],
                    'description' => $type['description'],
                    'sort_order' => $type['sort_order'],
                    'status' => 'active',
                ]
            );
        }

        // 4. Initial Contents for HOME
        $homeType = $createdTypes['home'];
        $homeContents = [
            // Hero Section
            [
                'section' => 'Hero Section',
                'key' => 'hero_eyebrow',
                'label' => 'Hero Eyebrow Text',
                'type' => 'text',
                'value' => 'RESEARCH | DISCIPLINE | GROWTH',
                'sort_order' => 1,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'hero_title',
                'label' => 'Hero Main Heading',
                'type' => 'text',
                'value' => "Making Markets\nWork for You",
                'sort_order' => 2,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'hero_description',
                'label' => 'Hero Subtitle Description',
                'type' => 'textarea',
                'value' => 'SEBI-registered research services with actionable insights, real-time market updates, and expert analyst support to empower your trading and investment decisions.',
                'sort_order' => 3,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'hero_script',
                'label' => 'Hero Watermark / Script Text',
                'type' => 'text',
                'value' => "A Smarter\nTomorrow.",
                'sort_order' => 4,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'hero_cta_primary',
                'label' => 'Primary CTA Button Text',
                'type' => 'button_text',
                'value' => 'Start KYC',
                'sort_order' => 5,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'hero_cta_secondary',
                'label' => 'Secondary CTA Button Text',
                'type' => 'button_text',
                'value' => 'Explore Services',
                'sort_order' => 6,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'hero_sebi_reg',
                'label' => 'SEBI Registration Number Display',
                'type' => 'text',
                'value' => 'N/A',
                'sort_order' => 7,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'hero_bse_enlistment',
                'label' => 'BSE Enlistment Number Display',
                'type' => 'text',
                'value' => 'N/A',
                'sort_order' => 8,
            ],

            // Stats Section
            [
                'section' => 'Market Stats Section',
                'key' => 'stats_years',
                'label' => 'Years of Market Excellence',
                'type' => 'text',
                'value' => '10+',
                'sort_order' => 10,
            ],
            [
                'section' => 'Market Stats Section',
                'key' => 'stats_clients',
                'label' => 'Active & Satisfied Clients',
                'type' => 'text',
                'value' => '5,000+',
                'sort_order' => 11,
            ],
            [
                'section' => 'Market Stats Section',
                'key' => 'stats_accuracy',
                'label' => 'Data & Research Driven Percentage',
                'type' => 'text',
                'value' => '100%',
                'sort_order' => 12,
            ],
            [
                'section' => 'Market Stats Section',
                'key' => 'stats_compliance',
                'label' => 'Compliance Badge Value',
                'type' => 'text',
                'value' => 'SEBI',
                'sort_order' => 13,
            ],

            // About Band Section
            [
                'section' => 'About Band Section',
                'key' => 'about_band_eyebrow',
                'label' => 'About Band Eyebrow',
                'type' => 'text',
                'value' => 'ABOUT WORTH MARKET RESEARCH',
                'sort_order' => 20,
            ],
            [
                'section' => 'About Band Section',
                'key' => 'about_band_title',
                'label' => 'About Band Heading',
                'type' => 'text',
                'value' => "Driven by Research.\nBuilt on Trust.",
                'sort_order' => 21,
            ],
            [
                'section' => 'About Band Section',
                'key' => 'about_band_description',
                'label' => 'About Band Description',
                'type' => 'textarea',
                'value' => 'Worth Market Research was founded with an unyielding commitment — to make institutional-grade research accessible, actionable, and transparent for disciplined market participants.',
                'sort_order' => 22,
            ],
            [
                'section' => 'About Band Section',
                'key' => 'about_band_banner_text',
                'label' => 'About Band Photo Overlay Text',
                'type' => 'text',
                'value' => "Better\nResearch.\nBigger\nOpportunities.",
                'sort_order' => 23,
            ],

            // Insights Section
            [
                'section' => 'Insights Section',
                'key' => 'insights_eyebrow',
                'label' => 'Insights Eyebrow',
                'type' => 'text',
                'value' => 'RESEARCH & INSIGHTS',
                'sort_order' => 30,
            ],
            [
                'section' => 'Insights Section',
                'key' => 'insights_title',
                'label' => 'Insights Heading',
                'type' => 'text',
                'value' => "Knowledge for\na Better Tomorrow",
                'sort_order' => 31,
            ],
            [
                'section' => 'Insights Section',
                'key' => 'insights_description',
                'label' => 'Insights Description',
                'type' => 'textarea',
                'value' => 'Explore our latest daily market commentary, breakout scans, and deep-dive technical reports.',
                'sort_order' => 32,
            ],
            [
                'section' => 'Insights Section',
                'key' => 'insights_quote',
                'label' => 'Insights Quote',
                'type' => 'textarea',
                'value' => "“Markets reward discipline.\nResearch creates certainty.”",
                'sort_order' => 33,
            ],

            // Why Choose Us Section
            [
                'section' => 'Why Choose Us Section',
                'key' => 'why_eyebrow',
                'label' => 'Why Choose Us Eyebrow',
                'type' => 'text',
                'value' => 'WHY CHOOSE US',
                'sort_order' => 40,
            ],
            [
                'section' => 'Why Choose Us Section',
                'key' => 'why_title',
                'label' => 'Why Choose Us Title',
                'type' => 'text',
                'value' => 'More Than Just Research',
                'sort_order' => 41,
            ],
            [
                'section' => 'Why Choose Us Section',
                'key' => 'why_subtitle',
                'label' => 'Why Choose Us Subtitle',
                'type' => 'textarea',
                'value' => 'We combine regulatory rigor with technical precision to deliver unmatched clarity.',
                'sort_order' => 42,
            ],
        ];

        // 5. Initial Contents for ABOUT US
        $aboutContents = [
            [
                'section' => 'Hero Section',
                'key' => 'about_hero_eyebrow',
                'label' => 'About Page Eyebrow',
                'type' => 'text',
                'value' => 'ABOUT WORTH MARKET RESEARCH',
                'sort_order' => 1,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'about_hero_title',
                'label' => 'About Page Main Heading',
                'type' => 'text',
                'value' => "Research with Purpose.\nTrust by Design.",
                'sort_order' => 2,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'about_hero_description',
                'label' => 'About Page Hero Description',
                'type' => 'textarea',
                'value' => 'We turn complex market movement into clear, actionable insight — helping investors and traders execute decisions with total confidence under Worth Market Research.',
                'sort_order' => 3,
            ],
            [
                'section' => 'Core Values Section',
                'key' => 'about_values_eyebrow',
                'label' => 'Values Section Eyebrow',
                'type' => 'text',
                'value' => 'OUR VALUES',
                'sort_order' => 10,
            ],
            [
                'section' => 'Core Values Section',
                'key' => 'about_values_title',
                'label' => 'Values Section Heading',
                'type' => 'text',
                'value' => 'The Principles Behind Every Recommendation',
                'sort_order' => 11,
            ],
            [
                'section' => 'Core Values Section',
                'key' => 'about_values_subtitle',
                'label' => 'Values Section Subtitle',
                'type' => 'textarea',
                'value' => 'We adhere to stringent compliance, disciplined risk control, and investor-first ethics.',
                'sort_order' => 12,
            ],
            [
                'section' => 'Institutional Mandate Section',
                'key' => 'about_mandate_title',
                'label' => 'Institutional Mandate Title',
                'type' => 'text',
                'value' => 'Institutional Integrity & Regulatory Rigor',
                'sort_order' => 20,
            ],
            [
                'section' => 'Institutional Mandate Section',
                'key' => 'about_mandate_description',
                'label' => 'Institutional Mandate Description',
                'type' => 'textarea',
                'value' => 'Every research report and technical advisory is vetted through robust quantitative and qualitative models under strict SEBI RA guidelines.',
                'sort_order' => 21,
            ],
            [
                'section' => 'Leadership Section',
                'key' => 'about_leadership_title',
                'label' => 'Research Leadership Heading',
                'type' => 'text',
                'value' => 'Led by Dedicated Market Professionals',
                'sort_order' => 30,
            ],
            [
                'section' => 'Leadership Section',
                'key' => 'about_leadership_desc',
                'label' => 'Research Leadership Description',
                'type' => 'textarea',
                'value' => 'Our research team brings seasoned market experience across equity derivatives, macroeconomic analysis, and corporate balance sheet forensics.',
                'sort_order' => 31,
            ],
        ];

        // 6. Initial Contents for SERVICES PAGE
        $servicesContents = [
            [
                'section' => 'Hero Section',
                'key' => 'services_hero_eyebrow',
                'label' => 'Services Hero Eyebrow',
                'type' => 'text',
                'value' => 'RESEARCH ADVISORY DESK',
                'sort_order' => 1,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'services_hero_title',
                'label' => 'Services Hero Heading',
                'type' => 'text',
                'value' => "Data-Driven Research.\nEngineered for Discipline.",
                'sort_order' => 2,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'services_hero_description',
                'label' => 'Services Hero Description',
                'type' => 'textarea',
                'value' => 'Specialized advisory across cash momentum, index options, stock futures, and compound equity wealth portfolios.',
                'sort_order' => 3,
            ],
            [
                'section' => 'Active Trading Desk',
                'key' => 'services_traders_eyebrow',
                'label' => 'Traders Desk Eyebrow',
                'type' => 'text',
                'value' => 'FOR ACTIVE TRADERS',
                'sort_order' => 10,
            ],
            [
                'section' => 'Active Trading Desk',
                'key' => 'services_traders_heading',
                'label' => 'Traders Desk Heading',
                'type' => 'text',
                'value' => 'Momentum & Derivatives Strategies',
                'sort_order' => 11,
            ],
            [
                'section' => 'Active Trading Desk',
                'key' => 'services_traders_desc',
                'label' => 'Traders Desk Description',
                'type' => 'textarea',
                'value' => 'Actionable intraday and swing setups on Stock Cash, Stock Futures, and Index Options with defined stop-loss and profit targets.',
                'sort_order' => 12,
            ],
            [
                'section' => 'Investor Wealth Desk',
                'key' => 'services_investors_eyebrow',
                'label' => 'Investors Desk Eyebrow',
                'type' => 'text',
                'value' => 'FOR LONG-TERM INVESTORS',
                'sort_order' => 20,
            ],
            [
                'section' => 'Investor Wealth Desk',
                'key' => 'services_investors_heading',
                'label' => 'Investors Desk Heading',
                'type' => 'text',
                'value' => 'Fundamental Wealth & Equity Compounding',
                'sort_order' => 21,
            ],
            [
                'section' => 'Investor Wealth Desk',
                'key' => 'services_investors_desc',
                'label' => 'Investors Desk Description',
                'type' => 'textarea',
                'value' => 'Multi-cap equity portfolios, economic growth themes, and comprehensive portfolio advisory for sustainable wealth creation.',
                'sort_order' => 22,
            ],
        ];

        // 7. Initial Contents for PRICING & PLANS
        $pricingContents = [
            [
                'section' => 'Hero Section',
                'key' => 'pricing_hero_eyebrow',
                'label' => 'Pricing Hero Eyebrow',
                'type' => 'text',
                'value' => 'TRANSPARENT PLANS',
                'sort_order' => 1,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'pricing_hero_title',
                'label' => 'Pricing Hero Heading',
                'type' => 'text',
                'value' => "Research Packages\nBuilt for Your Goals.",
                'sort_order' => 2,
            ],
            [
                'section' => 'Hero Section',
                'key' => 'pricing_hero_description',
                'label' => 'Pricing Hero Description',
                'type' => 'textarea',
                'value' => 'Clear, upfront pricing with no hidden charges. Choose from active trading services to long-term wealth portfolios.',
                'sort_order' => 3,
            ],
            [
                'section' => 'Pricing Header Section',
                'key' => 'pricing_table_eyebrow',
                'label' => 'Table Header Eyebrow',
                'type' => 'text',
                'value' => 'TRANSPARENT PRICING',
                'sort_order' => 10,
            ],
            [
                'section' => 'Pricing Header Section',
                'key' => 'pricing_table_title',
                'label' => 'Table Header Title',
                'type' => 'text',
                'value' => 'Our Service Pricing Plans',
                'sort_order' => 11,
            ],
            [
                'section' => 'Pricing Header Section',
                'key' => 'pricing_table_subtitle',
                'label' => 'Table Header Subtitle',
                'type' => 'textarea',
                'value' => 'Choose from flexible consultation, half-yearly, and yearly packages crafted for active market participants and discerning wealth builders.',
                'sort_order' => 12,
            ],
            [
                'section' => 'Compliance & Tax Notes',
                'key' => 'pricing_tax_note',
                'label' => 'GST & Tax Notice',
                'type' => 'text',
                'value' => '18% GST Applicable as per statutory Government of India regulations.',
                'sort_order' => 20,
            ],
            [
                'section' => 'Compliance & Tax Notes',
                'key' => 'pricing_onboarding_notice',
                'label' => 'Mandatory Onboarding Notice',
                'type' => 'textarea',
                'value' => 'Mandatory KYC identification and MITC agreement acceptance required prior to research advisory service delivery.',
                'sort_order' => 21,
            ],
        ];

        // 8. Initial Contents for CONTACT US
        $contactContents = [
            [
                'section' => 'Hero & Intro Section',
                'key' => 'contact_hero_eyebrow',
                'label' => 'Contact Page Eyebrow',
                'type' => 'text',
                'value' => 'WORTH MARKET RESEARCH',
                'sort_order' => 1,
            ],
            [
                'section' => 'Hero & Intro Section',
                'key' => 'contact_hero_title',
                'label' => 'Contact Page Main Heading',
                'type' => 'text',
                'value' => "Professional Support.\nPersonal Attention.",
                'sort_order' => 2,
            ],
            [
                'section' => 'Hero & Intro Section',
                'key' => 'contact_hero_description',
                'label' => 'Contact Page Hero Description',
                'type' => 'textarea',
                'value' => 'Your information is processed in strict compliance with SEBI standards. Our compliance and onboarding specialists at Worth Market Research will guide you through every step.',
                'sort_order' => 3,
            ],
            [
                'section' => 'Office & Contact Information',
                'key' => 'contact_email_display',
                'label' => 'Support Email Display',
                'type' => 'text',
                'value' => 'support@worthmarket.com',
                'sort_order' => 10,
            ],
            [
                'section' => 'Office & Contact Information',
                'key' => 'contact_phone_display',
                'label' => 'Support Helpline Number',
                'type' => 'text',
                'value' => '+91 1234567890',
                'sort_order' => 11,
            ],
            [
                'section' => 'Office & Contact Information',
                'key' => 'contact_location_display',
                'label' => 'Registered Office City & PIN',
                'type' => 'text',
                'value' => 'Seoni, Madhya Pradesh, 480661',
                'sort_order' => 12,
            ],
            [
                'section' => 'Office & Contact Information',
                'key' => 'contact_desk_hours',
                'label' => 'Analyst Desk Operating Hours',
                'type' => 'text',
                'value' => 'Monday – Friday, 9:00 AM – 6:00 PM IST',
                'sort_order' => 13,
            ],
            [
                'section' => 'Inquiry Form Section',
                'key' => 'contact_form_eyebrow',
                'label' => 'Inquiry Form Eyebrow',
                'type' => 'text',
                'value' => 'SEND AN INQUIRY',
                'sort_order' => 20,
            ],
            [
                'section' => 'Inquiry Form Section',
                'key' => 'contact_form_title',
                'label' => 'Inquiry Form Heading',
                'type' => 'text',
                'value' => 'Talk to an Analyst',
                'sort_order' => 21,
            ],
            [
                'section' => 'Inquiry Form Section',
                'key' => 'contact_form_success_message',
                'label' => 'Submission Success Message',
                'type' => 'textarea',
                'value' => 'Thank you! Your request has been securely registered. Our team will connect with you momentarily.',
                'sort_order' => 22,
            ],
        ];

        $allPageContents = [
            $createdTypes['home']->id => $homeContents,
            $createdTypes['about']->id => $aboutContents,
            $createdTypes['services']->id => $servicesContents,
            $createdTypes['pricing']->id => $pricingContents,
            $createdTypes['contact']->id => $contactContents,
        ];

        foreach ($allPageContents as $typeId => $items) {
            foreach ($items as $content) {
                Content::updateOrCreate(
                    [
                        'content_type_id' => $typeId,
                        'key' => $content['key'],
                    ],
                    [
                        'section' => $content['section'],
                        'label' => $content['label'],
                        'type' => $content['type'],
                        'value' => $content['value'],
                        'sort_order' => $content['sort_order'],
                        'is_protected' => true,
                        'status' => 'active',
                    ]
                );
            }
        }

        // 5. Initial Global Settings
        $settings = [
            ['key' => 'site_name', 'value' => 'Worth Market Research', 'type' => 'text', 'group' => 'general', 'label' => 'Website Brand Name'],
            ['key' => 'company_tagline', 'value' => 'SEBI-Registered Market Intelligence', 'type' => 'text', 'group' => 'general', 'label' => 'Company Tagline'],
            ['key' => 'company_email', 'value' => 'support@worthmarket.com', 'type' => 'text', 'group' => 'contact', 'label' => 'Support Email Address'],
            ['key' => 'company_phone', 'value' => '+91 1234567890', 'type' => 'text', 'group' => 'contact', 'label' => 'Support Phone Number'],
            ['key' => 'company_address', 'value' => 'Seoni, Madhya Pradesh, 480661, India', 'type' => 'textarea', 'group' => 'contact', 'label' => 'Registered Office Address'],
            ['key' => 'sebi_reg_number', 'value' => 'N/A', 'type' => 'text', 'group' => 'compliance', 'label' => 'SEBI Registration Number'],
            ['key' => 'bse_enlistment_number', 'value' => 'N/A', 'type' => 'text', 'group' => 'compliance', 'label' => 'BSE Enlistment Number'],
            ['key' => 'copyright_text', 'value' => '© 2026 Worth Market Research. All rights reserved. SEBI Registered Research Analyst.', 'type' => 'text', 'group' => 'general', 'label' => 'Footer Copyright Text'],
            ['key' => 'site_version', 'value' => '2.1.0', 'type' => 'text', 'group' => 'general', 'label' => 'Application Version'],
        ];

        foreach ($settings as $setting) {
            Setting::updateOrCreate(
                ['key' => $setting['key']],
                [
                    'value' => $setting['value'],
                    'type' => $setting['type'],
                    'group' => $setting['group'],
                    'label' => $setting['label'],
                ]
            );
        }
    }
}
