<?php

namespace App\Services;

use App\Models\LegalPage;
use App\Models\Service;
use App\Models\ServiceCategory;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\Response;

class SiteDataService
{
    /**
     * Per-request cache of active service categories for header/footer/nav.
     *
     * @var array<int, array<string, mixed>>|null
     */
    protected ?array $activeServiceCategoriesCache = null;
    /**
     * Get flagship services for the homepage.
     */
    public function getFlagshipServices(): array
    {
        try {
            $dbServices = Service::with('category')
                ->where('status', 'active')
                ->orderBy('sort_order')
                ->orderBy('id')
                ->take(4)
                ->get();

            if ($dbServices->count() >= 4) {
                return $dbServices->map(fn ($s) => [
                    'tag' => strtoupper($s->category?->name ?? 'RESEARCH'),
                    'title' => $s->name,
                    'desc' => $s->short_description ?? $s->description,
                    'features' => is_array($s->features) ? array_values(array_filter($s->features)) : ['Intraday & Swing recommendations', 'Strict entry, target & stop-loss', 'High liquidity momentum tracking'],
                    'image' => $s->image ?: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=800&q=85',
                    'url' => ($s->category && $s->category->status === 'active' && $s->category->slug)
                        ? route('services.category', ['slug' => $s->category->slug])
                        : $this->getPrimaryServiceUrl(),
                ])->toArray();
            }
        } catch (\Throwable $e) {
            // Graceful fallback if database table does not exist or error occurs
        }

        // Default flagship services
        return [
            [
                'tag' => 'EQUITY CASH',
                'title' => 'Delite Cash Market',
                'desc' => 'Selected cash-market ideas for active equity traders with clear risk levels and focused tracking on high-volume opportunities.',
                'features' => ['Intraday & Swing recommendations', 'Strict entry, target & stop-loss', 'High liquidity momentum tracking'],
                'image' => 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=800&q=85',
            ],
            [
                'tag' => 'OPTIONS MOMENTUM',
                'title' => 'Delite Stock Option',
                'desc' => 'Stock option calls formulated on real-time liquidity surges, volume breakouts, and favorable implied volatility metrics.',
                'features' => ['Defined risk-reward option strikes', 'Partial profit booking updates', 'Stop-loss revision upon confirmation'],
                'image' => 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=800&q=85',
            ],
            [
                'tag' => 'DERIVATIVES',
                'title' => 'Delite Stock Future',
                'desc' => 'High-conviction stock futures calls aligned with institutional price action, open interest changes, and trend continuation.',
                'features' => ['Price action breakout tracking', 'Leveraged risk mitigation model', 'Live market trail position alerts'],
                'image' => 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=800&q=90',
            ],
            [
                'tag' => 'INDICES TRADING',
                'title' => 'Delite Index Option',
                'desc' => 'Strategic Nifty & Bank Nifty index setups designed for intraday directional moves, volatility spikes, and weekly expiry momentum.',
                'features' => ['Nifty & Bank Nifty index calls', 'Option decay control framework', 'Live volatility guidance throughout trading'],
                'image' => 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=85',
            ],
        ];
    }

    /**
     * Get pricing categories and items dynamically from the database.
     *
     * @return array{categories: array<int, array<string, mixed>>, pricingData: array<int, array<string, mixed>>}
     */
    public function getPricingPageData(): array
    {
        try {
            $categories = ServiceCategory::query()
                ->where('status', 'active')
                ->whereHas('services', function ($sq) {
                    $sq->where('status', 'active')
                        ->whereHas('pricings', fn ($pq) => $pq->where('status', 'active'));
                })
                ->with([
                    'services' => function ($sq) {
                        $sq->where('status', 'active')
                            ->whereHas('pricings', fn ($pq) => $pq->where('status', 'active'))
                            ->orderBy('sort_order', 'asc')
                            ->orderBy('id', 'asc');
                    },
                    'services.pricings' => function ($pq) {
                        $pq->where('status', 'active')
                            ->orderBy('sort_order', 'asc')
                            ->orderBy('id', 'asc');
                    },
                ])
                ->orderBy('sort_order', 'asc')
                ->orderBy('id', 'asc')
                ->get();

            if ($categories->isNotEmpty()) {
                $categoryList = [];
                $pricingData = [];

                foreach ($categories as $cat) {
                    $categorySlug = $cat->slug ?: \Illuminate\Support\Str::slug($cat->name);
                    $categoryList[] = [
                        'id' => $cat->id,
                        'name' => $cat->name,
                        'slug' => $categorySlug,
                    ];

                    foreach ($cat->services as $service) {
                        $rows = $service->pricings->map(fn ($p) => [
                            'duration' => $p->duration,
                            'price' => $p->price_display ?: ('Rs. ' . number_format($p->price, 0)),
                        ])->toArray();

                        $pricingData[] = [
                            'service' => $service->name,
                            'category' => $categorySlug,
                            'rows' => $rows,
                        ];
                    }
                }

                return [
                    'categories' => $categoryList,
                    'pricingData' => $pricingData,
                ];
            }
        } catch (\Throwable $e) {
            // Graceful fallback if database error occurs
        }

        // Fallback default structure
        return [
            'categories' => [
                ['name' => 'Money Mantra', 'slug' => 'money-mantra'],
                ['name' => 'Express Services', 'slug' => 'express-services'],
            ],
            'pricingData' => $this->getDefaultPricingData(),
        ];
    }

    /**
     * Get pricing data grouped by category slug.
     */
    public function getPricingData(): array
    {
        return $this->getPricingPageData()['pricingData'];
    }

    /**
     * Fallback pricing package data if database is unavailable.
     */
    protected function getDefaultPricingData(): array
    {
        return [
            // Money Mantra
            [
                'service' => 'Delite Stock Cash',
                'category' => 'money-mantra',
                'rows' => [
                    ['duration' => 'Consultation charge', 'price' => 'Rs. 5,100'],
                    ['duration' => 'Half Yearly', 'price' => 'Rs. 85,000 + 18% GST'],
                    ['duration' => 'Yearly', 'price' => 'Rs. 150,000 + 18% GST'],
                ],
            ],
            [
                'service' => 'Delite Stock Option',
                'category' => 'money-mantra',
                'rows' => [
                    ['duration' => 'Consultation charge', 'price' => 'Rs. 5,100'],
                    ['duration' => 'Half Yearly', 'price' => 'Rs. 80,000 + 18% GST'],
                    ['duration' => 'Yearly', 'price' => 'Rs. 150,000 + 18% GST'],
                ],
            ],
            [
                'service' => 'Delite Stock Future',
                'category' => 'money-mantra',
                'rows' => [
                    ['duration' => 'Consultation charge', 'price' => 'Rs. 5,100'],
                    ['duration' => 'Half Yearly', 'price' => 'Rs. 90,000 + 18% GST'],
                    ['duration' => 'Yearly', 'price' => 'Rs. 150,000 + 18% GST'],
                ],
            ],
            [
                'service' => 'Delite Index Future',
                'category' => 'money-mantra',
                'rows' => [
                    ['duration' => 'Consultation charge', 'price' => 'Rs. 5,100'],
                    ['duration' => 'Half Yearly', 'price' => 'Rs. 90,000 + 18% GST'],
                    ['duration' => 'Yearly', 'price' => 'Rs. 150,000 + 18% GST'],
                ],
            ],
            [
                'service' => 'Delite Index Option',
                'category' => 'money-mantra',
                'rows' => [
                    ['duration' => 'Consultation charge', 'price' => 'Rs. 5,100'],
                    ['duration' => 'Half Yearly', 'price' => 'Rs. 85,000 + 18% GST'],
                    ['duration' => 'Yearly', 'price' => 'Rs. 150,000 + 18% GST'],
                ],
            ],

            // Express Services
            [
                'service' => 'Delite Long-Term Equity',
                'category' => 'express-services',
                'rows' => [
                    ['duration' => 'Consultation charge', 'price' => 'Rs. 5,100'],
                    ['duration' => 'Half Yearly', 'price' => 'Rs. 75,000 + 18% GST'],
                    ['duration' => 'Yearly', 'price' => 'Rs. 135,000 + 18% GST'],
                ],
            ],
            [
                'service' => 'Delite Portfolio Advisory',
                'category' => 'express-services',
                'rows' => [
                    ['duration' => 'Consultation charge', 'price' => 'Rs. 5,100'],
                    ['duration' => 'Half Yearly', 'price' => 'Rs. 85,000 + 18% GST'],
                    ['duration' => 'Yearly', 'price' => 'Rs. 150,000 + 18% GST'],
                ],
            ],
            [
                'service' => 'Delite HNI Wealth Research',
                'category' => 'express-services',
                'rows' => [
                    ['duration' => 'Consultation charge', 'price' => 'Rs. 10,000'],
                    ['duration' => 'Half Yearly', 'price' => 'Rs. 125,000 + 18% GST'],
                    ['duration' => 'Yearly', 'price' => 'Rs. 225,000 + 18% GST'],
                ],
            ],
        ];
    }

    /**
     * Get active service categories ordered for public navigation (Header & Footer).
     * Falls back to default entries only when the service_categories table is completely unseeded.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getActiveServiceCategories(): array
    {
        if ($this->activeServiceCategoriesCache !== null) {
            return $this->activeServiceCategoriesCache;
        }

        try {
            $categories = ServiceCategory::where('status', 'active')
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();

            if ($categories->isNotEmpty() || ServiceCategory::count() > 0) {
                return $this->activeServiceCategoriesCache = $categories->map(fn ($cat) => [
                    'id' => $cat->id,
                    'name' => $cat->name,
                    'slug' => $cat->slug,
                    'description' => $cat->description ?: 'Specialized SEBI-registered research services.',
                    'url' => url('/services/' . $cat->slug),
                ])->toArray();
            }
        } catch (\Throwable $e) {
            // Graceful fallback if table is unavailable
        }

        return $this->activeServiceCategoriesCache = [
            [
                'id' => null,
                'name' => 'Money Mantra',
                'slug' => 'money-mantra',
                'description' => 'Cash, Options & Futures Research',
                'url' => url('/services/money-mantra'),
            ],
            [
                'id' => null,
                'name' => 'Express Services',
                'slug' => 'express-services',
                'description' => 'Long-Term Wealth Portfolios',
                'url' => url('/services/express-services'),
            ],
        ];
    }

    /**
     * Get the URL of the primary (first) active service category.
     */
    public function getPrimaryServiceUrl(): string
    {
        $categories = $this->getActiveServiceCategories();

        return $categories[0]['url'] ?? url('/services/money-mantra');
    }

    /**
     * Resolve unified public Services page data (category metadata + dynamic services & features)
     * by ServiceCategory slug. Returns null when an explicit slug does not match an active category.
     *
     * @return array{category: array<string, mixed>, cards: array<int, array<string, mixed>>}|null
     */
    public function getServiceCategoryPageData(?string $slug = null): ?array
    {
        try {
            $totalCategories = ServiceCategory::count();

            if ($totalCategories > 0) {
                $baseQuery = ServiceCategory::where('status', 'active')
                    ->orderBy('sort_order')
                    ->orderBy('id');

                $category = null;
                if ($slug !== null && $slug !== '') {
                    $category = (clone $baseQuery)->where('slug', $slug)->first();

                    if (!$category && in_array($slug, ['for-trader', 'for-investor'], true)) {
                        $legacySlug = $slug === 'for-trader' ? 'trader' : 'investor';
                        $category = (clone $baseQuery)->where('slug', $legacySlug)->first();
                    }
                } else {
                    $category = $baseQuery->first();
                }

                if (!$category) {
                    return null;
                }

                $dbServices = Service::where('category_id', $category->id)
                    ->where('status', 'active')
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get();

                $cards = $dbServices->map(function (Service $service) {
                    $features = is_array($service->features)
                        ? array_values(array_filter(array_map(fn ($f) => trim((string) $f), $service->features)))
                        : [];

                    return [
                        'name' => $service->name,
                        'slug' => $service->slug,
                        'description' => $service->short_description ?: strip_tags((string) $service->description),
                        'features' => $features,
                        'image' => $service->image,
                    ];
                })->toArray();

                return [
                    'category' => [
                        'id' => $category->id,
                        'name' => $category->name,
                        'slug' => $category->slug,
                        'title' => $category->name,
                        'hero_title' => $category->name,
                        'description' => $category->description ?: 'Specialized SEBI-registered research and actionable market intelligence.',
                    ],
                    'cards' => $cards,
                ];
            }
        } catch (\Throwable $e) {
            // Graceful fallback when table is unavailable
        }

        // Unseeded fallback so fresh installs and unseeded tests still render cleanly
        $normalized = ($slug === null || $slug === '') ? 'money-mantra' : $slug;

        if (!in_array($normalized, ['money-mantra', 'express-services', 'for-trader', 'trader', 'for-investor', 'investor'], true)) {
            return null;
        }

        $isInvestor = in_array($normalized, ['express-services', 'for-investor', 'investor'], true);
        $defaultFeatures = [
            'Precise entry, stop-loss and multiple profit targets',
            'Real-time market updates during active session',
            'Daily follow-up alerts and position management',
        ];

        $rawCards = $isInvestor
            ? [
                ['Long-term Equity Research', 'Fundamentally sound equity growth ideas with 1-3 year horizon.'],
                ['Strategic Portfolio Review', 'Periodic health checks, rebalancing, and risk alignment for your capital.'],
                ['HNI Bespoke Research', 'Direct senior analyst advisory for substantial investment portfolios.'],
            ]
            : [
                ['Delite Stock Cash', 'High-volume momentum ideas for active cash equity traders.'],
                ['Delite Stock Option', 'Directional options strategies based on liquidity and price volatility.'],
                ['Delite Stock Future', 'Structured futures setups with defined leverage and risk discipline.'],
                ['Delite Index Future', 'Nifty & Bank Nifty futures recommendations for trending market conditions.'],
                ['Delite Index Option', 'High-momentum index options strategies formulated around volatility spikes.'],
            ];

        $fallbackName = $isInvestor ? 'Express Services' : 'Money Mantra';
        $fallbackSlug = $isInvestor ? 'express-services' : 'money-mantra';

        return [
            'category' => [
                'id' => null,
                'name' => $fallbackName,
                'slug' => $fallbackSlug,
                'title' => $fallbackName,
                'hero_title' => $isInvestor ? "Research Built for\nPatient Investors." : "Precision Research for\nActive Traders.",
                'description' => $isInvestor
                    ? 'Thorough, fundamentally driven equity analysis designed to preserve and compound capital across business cycles.'
                    : 'Fast, liquid, risk-calibrated recommendations across Cash, Stock Options, Futures, and Indices.',
            ],
            'cards' => array_map(fn ($item) => [
                'name' => $item[0],
                'slug' => \Illuminate\Support\Str::slug($item[0]),
                'description' => $item[1],
                'features' => $defaultFeatures,
                'image' => null,
            ], $rawCards),
        ];
    }

    /**
     * Legacy helper retained for compatibility: returns [name, description] pairs.
     */
    public function getServiceCards(bool $forInvestor = false): array
    {
        $data = $this->getServiceCategoryPageData($forInvestor ? 'for-investor' : 'for-trader');
        if (!$data) {
            return [];
        }

        return array_map(fn ($c) => [$c['name'], $c['description']], $data['cards']);
    }

    /**
     * Get regulatory disclosures.
     */
    public function getRegulatorySections(): array
    {
        $defaultSections = [
            'disclosure' => [
                'id' => 'disclosure',
                'title' => 'Disclosure',
                'paragraphs' => [
                    'Worth Market Research provides research and market information in accordance with the applicable regulatory framework. Research views may change when market conditions, company information, or risk factors change.',
                    'The company, its research personnel, or associated persons may have interests in securities discussed in research material where permitted by law. Any material conflict of interest applicable to a recommendation will be disclosed with the relevant report.',
                ],
            ],
            'investor-charter' => [
                'id' => 'investor-charter',
                'title' => 'Investor Charter',
                'paragraphs' => [
                    'Clients are entitled to fair, transparent, timely, and professional research services. They should receive clear information about service scope, fees, risks, complaint channels, and the limitations of research recommendations.',
                    'Investors should provide accurate KYC and risk-profile information, review all communication carefully, maintain confidentiality of login credentials, and independently assess whether a recommendation is suitable for their objectives and risk appetite.',
                ],
            ],
            'grievance-redressal' => [
                'id' => 'grievance-redressal',
                'title' => 'Grievance Redressal',
                'paragraphs' => [
                    'Raise your concern first with our support desk at support@worthmarket.com. If the matter remains unresolved, write to the Compliance Officer at compliance@worthmarket.com with your Client ID, contact details, supporting documents, and a clear description of the issue.',
                    'We aim to acknowledge complaints promptly and provide a reasoned response within the timeframe prescribed by applicable regulations. Investors may use the appropriate SEBI grievance platform when an eligible complaint is not resolved satisfactorily.',
                ],
            ],
            'disclaimer' => [
                'id' => 'disclaimer',
                'title' => 'Disclaimer',
                'paragraphs' => [
                    'Research content is provided for informational and educational purposes and does not guarantee returns. Market prices can move rapidly, and past performance is not indicative of future results.',
                    'Clients remain responsible for their investment and trading decisions. Consider your financial position, investment objectives, experience, and risk tolerance, and consult an independent professional where necessary.',
                ],
            ],
            'privacy-policy' => [
                'id' => 'privacy-policy',
                'title' => 'Privacy Policy',
                'paragraphs' => [
                    'We may collect identity, contact, KYC, transaction-reference, device, and service-usage information required to onboard clients, provide research services, maintain security, meet legal obligations, and respond to support requests.',
                    'Information is used only for legitimate business, compliance, security, and service-delivery purposes. It may be shared with authorized service providers or regulatory authorities when required, subject to appropriate safeguards. We do not sell personal information.',
                    'Reasonable technical and organizational safeguards are used to protect data. Clients may contact support@worthmarket.com to request access, correction, or assistance regarding their personal information, subject to legal retention requirements.',
                ],
            ],
            'refund-policy' => [
                'id' => 'refund-policy',
                'title' => 'Refund Policy',
                'paragraphs' => [
                    'Service fees are charged for access to research services and resources. Before making payment, clients should review the selected service, duration, inclusions, pricing, taxes, and suitability.',
                    'Refund requests, where legally permissible, are assessed against the service activation status, resources already delivered, and the written terms accepted at purchase. Approved refunds are processed to the original payment method after required verification.',
                ],
            ],
            'standard-warning' => [
                'id' => 'standard-warning',
                'title' => 'Standard Warning',
                'paragraphs' => [
                    'Investment in the securities market is subject to market risks. Read all related documents carefully before investing.',
                    'Registration granted by SEBI, enlistment with BSE, and certification from NISM do not guarantee the performance of an intermediary or provide any assurance of returns to investors. Securities quoted are for illustration only and are not recommendatory unless expressly stated in an authorized research report.',
                ],
            ],
            'terms-and-conditions' => [
                'id' => 'terms-and-conditions',
                'title' => 'Terms & Conditions',
                'paragraphs' => [
                    'By accessing or using the services provided by Worth Market Research, you agree to be bound by these Terms and Conditions, our Privacy Policy, and any regulatory disclaimers issued under SEBI guidelines.',
                    'Our research services are strictly advisory and informational. All investment and trading decisions are made solely at your own discretion and risk. Client access to research portals and materials is personal, non-transferable, and subject to compliance with KYC and regulatory standards.',
                ],
            ],
        ];

        try {
            // Remove any pages explicitly marked inactive/draft/archived in DB
            $inactiveSlugs = LegalPage::whereNotIn('status', ['published', 'active'])
                ->pluck('slug')
                ->map(fn ($s) => strtolower(trim((string) $s)))
                ->toArray();

            foreach ($inactiveSlugs as $inactiveSlug) {
                unset($defaultSections[$inactiveSlug]);
            }

            $dbPages = LegalPage::whereIn('status', ['published', 'active'])->get();

            foreach ($dbPages as $p) {
                $slug = $p->slug;
                $defaultSections[$slug] = [
                    'id' => $slug,
                    'title' => $p->title,
                    'content' => $p->content,
                    'paragraphs' => array_filter(array_map('trim', explode("\n\n", strip_tags(str_replace(['</p>', '<br>', '<br/>', '<br />'], "\n\n", $p->content))))),
                ];
            }
        } catch (\Throwable $e) {
            // Graceful fallback if database table does not exist or error occurs
        }

        return array_values($defaultSections);
    }

    /**
     * Get all regulatory and custom legal links for the website footer.
     */
    public function getFooterRegulatoryLinks(): array
    {
        $links = [
            'disclosure' => ['title' => 'Disclosure', 'url' => url('/disclosure')],
            'investor-charter' => ['title' => 'Investor Charter', 'url' => url('/investor-charter')],
            'grievance-redressal' => ['title' => 'Grievance Redressal', 'url' => url('/grievance-redressal')],
            'disclaimer' => ['title' => 'Disclaimer', 'url' => url('/disclaimer')],
            'privacy-policy' => ['title' => 'Privacy Policy', 'url' => url('/privacy-policy')],
            'refund-policy' => ['title' => 'Refund Policy', 'url' => url('/refund-policy')],
            'terms-and-conditions' => ['title' => 'Terms & Conditions', 'url' => url('/terms-and-conditions')],
            'standard-warning' => ['title' => 'Standard Warning', 'url' => url('/standard-warning')],
        ];

        $topLevelSlugs = array_keys($links);

        try {
            // Remove any pages explicitly marked inactive/draft/archived in DB
            $inactiveSlugs = LegalPage::whereNotIn('status', ['active', 'published'])
                ->pluck('slug')
                ->map(fn ($s) => strtolower(trim((string) $s)))
                ->toArray();

            foreach ($inactiveSlugs as $inactiveSlug) {
                unset($links[$inactiveSlug]);
            }

            $dbPages = LegalPage::whereIn('status', ['active', 'published'])
                ->orderBy('id', 'asc')
                ->get();

            foreach ($dbPages as $page) {
                $slug = $page->slug;
                $url = in_array($slug, $topLevelSlugs) ? url('/' . $slug) : url('/legal/' . $slug);
                $links[$slug] = [
                    'title' => $page->title,
                    'url' => $url,
                ];
            }
        } catch (\Throwable $e) {
            // Fallback to default statutory links if database unavailable
        }

        return array_values($links);
    }

    /**
     * Get dynamic content for the Homepage from Content Type + Content CMS.
     */
    public function getHomeContent(): array
    {
        $defaults = [
            'hero_eyebrow' => 'RESEARCH | DISCIPLINE | GROWTH',
            'hero_title' => "Making Markets\nWork for You",
            'hero_description' => 'SEBI-registered research services with actionable insights, real-time market updates, and expert analyst support to empower your trading and investment decisions.',
            'hero_script' => "A Smarter\nTomorrow.",
            'hero_cta_primary' => 'Start KYC',
            'hero_cta_secondary' => 'Explore Services',
            'hero_sebi_reg' => 'INH000030700',
            'hero_bse_enlistment' => '7575',
            'stats_years' => '10+',
            'stats_clients' => '5,000+',
            'stats_accuracy' => '100%',
            'stats_compliance' => 'SEBI',
            'about_band_eyebrow' => 'ABOUT WORTH MARKET RESEARCH',
            'about_band_title' => "Driven by Research.\nBuilt on Trust.",
            'about_band_description' => 'Worth Market Research was founded with an unyielding commitment — to make institutional-grade research accessible, actionable, and transparent for disciplined market participants.',
            'about_band_banner_text' => "Better\nResearch.\nBigger\nOpportunities.",
            'insights_eyebrow' => 'RESEARCH & INSIGHTS',
            'insights_title' => "Knowledge for\na Better Tomorrow",
            'insights_description' => 'Explore our latest daily market commentary, breakout scans, and deep-dive technical reports.',
            'insights_quote' => "“Markets reward discipline.\nResearch creates certainty.”",
            'why_eyebrow' => 'WHY CHOOSE US',
            'why_title' => 'More Than Just Research',
            'why_subtitle' => 'We combine regulatory rigor with technical precision to deliver unmatched clarity.',
        ];

        try {
            $homeType = \App\Models\ContentType::where('slug', 'home')->first();
            if ($homeType) {
                $contents = \App\Models\Content::where('content_type_id', $homeType->id)
                    ->where('status', 'active')
                    ->pluck('value', 'key')
                    ->toArray();

                $homeContent = array_merge($defaults, array_filter($contents));
                $settings = $this->getSettings();
                $homeContent['hero_sebi_reg'] = $settings['sebi_registration_no'] ?? 'N/A';
                $homeContent['hero_bse_enlistment'] = $settings['bse_enlistment_number'] ?? 'N/A';

                return $homeContent;
            }
        } catch (\Throwable $e) {
            // fallback to defaults on error
        }

        $settings = $this->getSettings();
        $defaults['hero_sebi_reg'] = $settings['sebi_registration_no'] ?? 'N/A';
        $defaults['hero_bse_enlistment'] = $settings['bse_enlistment_number'] ?? 'N/A';

        return $defaults;
    }

    /**
     * Get global settings dictionary.
     */
    public function getSettings(): array
    {
        try {
            $raw = \App\Models\Setting::all()->pluck('value', 'key')->toArray();

            $aliases = [
                'site_name' => $raw['site_name'] ?? 'Worth Market Research',
                'site_tagline' => $raw['company_tagline'] ?? ($raw['site_tagline'] ?? 'SEBI-Registered Market Intelligence'),
                'company_tagline' => $raw['company_tagline'] ?? ($raw['site_tagline'] ?? 'SEBI-Registered Market Intelligence'),
                'contact_email' => $raw['company_email'] ?? ($raw['contact_email'] ?? 'support@worthmarket.com'),
                'company_email' => $raw['company_email'] ?? ($raw['contact_email'] ?? 'support@worthmarket.com'),
                'compliance_officer_email' => $raw['compliance_officer_email'] ?? ($raw['company_email'] ?? 'compliance@worthmarket.com'),
                'contact_phone' => $raw['company_phone'] ?? ($raw['contact_phone'] ?? '+91 1234567890'),
                'company_phone' => $raw['company_phone'] ?? ($raw['contact_phone'] ?? '+91 1234567890'),
                'office_address' => $raw['company_address'] ?? ($raw['office_address'] ?? 'Seoni, Madhya Pradesh, 480661, India'),
                'company_address' => $raw['company_address'] ?? ($raw['office_address'] ?? 'Seoni, Madhya Pradesh, 480661, India'),
                'sebi_reg_number' => $raw['sebi_reg_number'] ?? ($raw['sebi_registration_no'] ?? ($raw['sebi_reg_no'] ?? 'INH000030700')),
                'sebi_registration_no' => $raw['sebi_reg_number'] ?? ($raw['sebi_registration_no'] ?? ($raw['sebi_reg_no'] ?? 'INH000030700')),
                'bse_enlistment_number' => $raw['bse_enlistment_number'] ?? ($raw['bse_enlistment_no'] ?? '7575'),
                'bse_enlistment_no' => $raw['bse_enlistment_number'] ?? ($raw['bse_enlistment_no'] ?? '7575'),
                'copyright_text' => $raw['copyright_text'] ?? ('© ' . date('Y') . ' ' . ($raw['site_name'] ?? 'Worth Market Research') . '. All rights reserved.'),
                'site_logo' => $raw['site_logo'] ?? null,
                'admin_logo' => $raw['admin_logo'] ?? null,
                'site_favicon' => $raw['site_favicon'] ?? ($raw['favicon'] ?? null),
                'site_loader' => $raw['site_loader'] ?? null,
                'payment_bank_name' => $raw['payment_bank_name'] ?? 'M Small Finance Bank',
                'payment_account_name' => $raw['payment_account_name'] ?? ($raw['site_name'] ?? 'Worth Market Research Services'),
                'payment_account_number' => $raw['payment_account_number'] ?? '1234567890',
                'payment_ifsc' => $raw['payment_ifsc'] ?? 'SBI000000',
                'payment_swift_code' => $raw['payment_swift_code'] ?? 'ABCDIIII',
                'payment_account_type' => $raw['payment_account_type'] ?? 'Current Account',
                'payment_branch' => $raw['payment_branch'] ?? '',
                'payment_upi_id' => $raw['payment_upi_id'] ?? 'money@marketservice',
                'payment_upi_name' => $raw['payment_upi_name'] ?? ($raw['site_name'] ?? 'Worth Market Research Services'),
                'payment_qr' => $raw['payment_qr'] ?? null,
                'payment_note' => $raw['payment_note'] ?? 'Choose your preferred payment method to activate your Worth Market Research services instantly via encrypted gateway.',
                'site_disclaimer_content' => !empty($raw['site_disclaimer_content'])
                    ? $raw['site_disclaimer_content']
                    : $this->getDefaultDisclaimerContent(),
            ];

            return array_merge($aliases, $raw);
        } catch (\Throwable $e) {
            return [];
        }
    }

    /**
     * Default site-entry disclaimer modal content.
     */
    public function getDefaultDisclaimerContent(): string
    {
        return <<<'TEXT'
"Investment in securities market are subject to market risks. Read all the related documents carefully before investing."
Registration granted by SEBI, membership of BASL and certification from NISM in no way guarantee performance of the intermediary or provide any assurance of returns to investors.
KINDLY NOTE Worth Market Research DO NOT PROVIDE ANY PROFIT SHARING SERVICES, GUARANTEED SERVICE AND SERVICES WHICH ARE NOT MENTIONED IN OUR WEBSITE, IF ANY PERSON TRY TO SELL SUCH TYPE OF PRODUCT KINDLY CALL ON +91 1234567890

स्टॉक और कमोडिटी मार्केट में निवेश / ट्रेडिंग बाजार के जोखिम के अधीन हैं कृपया ध्यान दें ! Worth Market Research ऐसी कोई सर्विस उपलब्ध नहीं कराती हैं जो हमारी वेबसाइट पर उपलब्ध नहीं हैं जैसे -, गारंटी प्रॉफिट सर्विस, प्रॉफिट और लॉस शेयरिंग सर्विस, पोर्टफोलियो मैनेजमेंट सर्विस अथवा डीमैट ट्रेडिंग सर्विस, यदि कोई व्यक्ति ऐसी कोई सर्विस आपको उपलब्ध कराने का वादा करता हैं हैं तो आप हमें हमारे आधिकारिक नंबर पर कॉल करें अथवा आप हमें support@worthmarket.com ईमेल आईडी पर मेल करके इस बारे में जानकारी दे सकते है

Note* If you subscribed any services with us, it means you took it from your wish, we are not force you to do the same and also you read all term and condition & disclaimers of Worth Market Research and agree as well. नोट *यदि आपने हमारे साथ किसी भी सेवा की सदस्यता ली है, तो इसका मतलब है कि आपने इसे अपनी इच्छा से लिया है, हम आपको ऐसा करने के लिए बाध्य नहीं कर रहे हैं और साथ ही आप Worth Market Research के सभी टर्म एंड कंडीशन और अस्वीकरणों को पढ़ते हैं और साथ ही सहमत हैं।

Note - Our registered communication details are available on our official website and Email Id is support@worthmarket.com please do not entertain any unauthorized number or email id even if they try to represent as Worth Market Research.
TEXT;
    }

    /**
     * Get real-time Indian stock market data for the ticker strip.
     * Fetched from Yahoo Finance v8 chart API (free, reliable real-time Indian market data).
     * Cached for 60 seconds to ensure high performance and prevent rate limiting.
     */
    public function getMarketTickerData(): array
    {
        return Cache::remember('market_ticker_realtime_data', 60, function () {
            $symbols = [
                ['name' => 'NIFTY 50', 'symbol' => '^NSEI', 'fallback' => 22420.50, 'fb_change' => -198.50, 'fb_pct' => -0.88],
                ['name' => 'SENSEX', 'symbol' => '^BSESN', 'fallback' => 71910.20, 'fb_change' => -570.60, 'fb_pct' => -0.79],
                ['name' => 'BANK NIFTY', 'symbol' => '^NSEBANK', 'fallback' => 54450.75, 'fb_change' => -182.30, 'fb_pct' => -0.33],
                ['name' => 'NIFTY IT', 'symbol' => '^CNXIT', 'fallback' => 28304.70, 'fb_change' => 599.90, 'fb_pct' => 2.16],
                ['name' => 'RELIANCE', 'symbol' => 'RELIANCE.NS', 'fallback' => 1167.70, 'fb_change' => -19.30, 'fb_pct' => -1.63],
                ['name' => 'HDFC BANK', 'symbol' => 'HDFCBANK.NS', 'fallback' => 721.20, 'fb_change' => 12.50, 'fb_pct' => 1.76],
                ['name' => 'ICICI BANK', 'symbol' => 'ICICIBANK.NS', 'fallback' => 1310.60, 'fb_change' => -11.10, 'fb_pct' => -0.84],
                ['name' => 'TCS', 'symbol' => 'TCS.NS', 'fallback' => 2075.00, 'fb_change' => 24.40, 'fb_pct' => 1.19],
                ['name' => 'INFOSYS', 'symbol' => 'INFY.NS', 'fallback' => 1435.50, 'fb_change' => 18.20, 'fb_pct' => 1.28],
                ['name' => 'SBI', 'symbol' => 'SBIN.NS', 'fallback' => 785.40, 'fb_change' => 4.20, 'fb_pct' => 0.54],
                ['name' => 'BHARTI AIRTEL', 'symbol' => 'BHARTIARTL.NS', 'fallback' => 1640.20, 'fb_change' => 14.80, 'fb_pct' => 0.91],
                ['name' => 'TATA MOTORS', 'symbol' => 'TATAMOTORS.NS', 'fallback' => 965.80, 'fb_change' => -6.40, 'fb_pct' => -0.66],
            ];

            try {
                $responses = Http::pool(function (Pool $pool) use ($symbols) {
                    return array_map(function ($item) use ($pool) {
                        return $pool->withoutVerifying()->withHeaders([
                            'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                            'Accept' => 'application/json',
                        ])->timeout(3)->get('https://query1.finance.yahoo.com/v8/finance/chart/' . urlencode($item['symbol']) . '?interval=1d&range=1d');
                    }, $symbols);
                });

                $results = [];
                foreach ($symbols as $i => $item) {
                    $res = $responses[$i] ?? null;
                    if ($res instanceof Response && $res->successful()) {
                        $meta = $res->json('chart.result.0.meta') ?? [];
                        $price = (float) ($meta['regularMarketPrice'] ?? $item['fallback']);
                        $change = (float) ($meta['fulldayChange'] ?? $item['fb_change']);
                        $percent = (float) ($meta['regularMarketChangePercent'] ?? $item['fb_pct']);

                        $results[] = [
                            'name' => $item['name'],
                            'symbol' => $item['symbol'],
                            'price' => number_format($price, 2),
                            'change' => ($change >= 0 ? '+' : '') . number_format($change, 2),
                            'percent' => ($percent >= 0 ? '+' : '') . number_format($percent, 2) . '%',
                            'is_up' => $change >= 0,
                        ];
                    } else {
                        $results[] = [
                            'name' => $item['name'],
                            'symbol' => $item['symbol'],
                            'price' => number_format($item['fallback'], 2),
                            'change' => ($item['fb_change'] >= 0 ? '+' : '') . number_format($item['fb_change'], 2),
                            'percent' => ($item['fb_pct'] >= 0 ? '+' : '') . number_format($item['fb_pct'], 2) . '%',
                            'is_up' => $item['fb_change'] >= 0,
                        ];
                    }
                }
                return $results;
            } catch (\Throwable $e) {
                return array_map(function ($item) {
                    return [
                        'name' => $item['name'],
                        'symbol' => $item['symbol'],
                        'price' => number_format($item['fallback'], 2),
                        'change' => ($item['fb_change'] >= 0 ? '+' : '') . number_format($item['fb_change'], 2),
                        'percent' => ($item['fb_pct'] >= 0 ? '+' : '') . number_format($item['fb_pct'], 2) . '%',
                        'is_up' => $item['fb_change'] >= 0,
                    ];
                }, $symbols);
            }
        });
    }
}
