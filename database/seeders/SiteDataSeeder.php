<?php

namespace Database\Seeders;

use App\Models\AboutSection;
use App\Models\BlogCategory;
use App\Models\BlogPost;
use App\Models\LegalPage;
use App\Models\Service;
use App\Models\ServiceCategory;
use Illuminate\Database\Seeder;

class SiteDataSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Service Categories
        $traderCat = ServiceCategory::updateOrCreate(
            ['slug' => 'trader'],
            [
                'name' => 'Services Money Mantra',
                'description' => 'Momentum, intraday, and derivative research setups designed for active market participants.',
                'status' => 'active',
                'sort_order' => 1,
            ]
        );

        $investorCat = ServiceCategory::updateOrCreate(
            ['slug' => 'investor'],
            [
                'name' => 'Express Services',
                'description' => 'Long-term equity, portfolio management, and bespoke wealth advisory.',
                'status' => 'active',
                'sort_order' => 2,
            ]
        );

        // 2. Services Money Mantra
        $traderServices = [
            [
                'category_id' => $traderCat->id,
                'name' => 'Delite Stock Cash',
                'slug' => 'delite-stock-cash',
                'short_description' => 'High-volume momentum ideas for active cash equity traders.',
                'description' => 'Selected cash-market ideas for active equity traders with clear risk levels and focused tracking on high-volume opportunities.',
                'price' => 85000.00,
                'duration' => 'Half Yearly',
                'features' => ['Intraday & Swing recommendations', 'Strict entry, target & stop-loss', 'High liquidity momentum tracking'],
                'image' => 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=800&q=85',
                'icon' => 'trending-up',
                'status' => 'active',
                'sort_order' => 1,
            ],
            [
                'category_id' => $traderCat->id,
                'name' => 'Delite Stock Option',
                'slug' => 'delite-stock-option',
                'short_description' => 'Directional options strategies based on liquidity and price volatility.',
                'description' => 'Stock option calls formulated on real-time liquidity surges, volume breakouts, and favorable implied volatility metrics.',
                'price' => 80000.00,
                'duration' => 'Half Yearly',
                'features' => ['Defined risk-reward option strikes', 'Partial profit booking updates', 'Stop-loss revision upon confirmation'],
                'image' => 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=800&q=85',
                'icon' => 'activity',
                'status' => 'active',
                'sort_order' => 2,
            ],
            [
                'category_id' => $traderCat->id,
                'name' => 'Delite Stock Future',
                'slug' => 'delite-stock-future',
                'short_description' => 'Structured futures setups with defined leverage and risk discipline.',
                'description' => 'High-conviction stock futures calls aligned with institutional price action, open interest changes, and trend continuation.',
                'price' => 90000.00,
                'duration' => 'Half Yearly',
                'features' => ['Price action breakout tracking', 'Leveraged risk mitigation model', 'Live market trail position alerts'],
                'image' => 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=800&q=90',
                'icon' => 'bar-chart-2',
                'status' => 'active',
                'sort_order' => 3,
            ],
            [
                'category_id' => $traderCat->id,
                'name' => 'Delite Index Future',
                'slug' => 'delite-index-future',
                'short_description' => 'Nifty & Bank Nifty futures recommendations for trending market conditions.',
                'description' => 'Strategic Nifty and Bank Nifty futures setups aligned with institutional volume profiles and key support/resistance pivots.',
                'price' => 90000.00,
                'duration' => 'Half Yearly',
                'features' => ['Index open interest tracking', 'Dynamic trailing stop-loss', 'Intraday & positional calls'],
                'image' => 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=85',
                'icon' => 'pie-chart',
                'status' => 'active',
                'sort_order' => 4,
            ],
            [
                'category_id' => $traderCat->id,
                'name' => 'Delite Index Option',
                'slug' => 'delite-index-option',
                'short_description' => 'High-momentum index options strategies formulated around volatility spikes.',
                'description' => 'Strategic Nifty & Bank Nifty index setups designed for intraday directional moves, volatility spikes, and weekly expiry momentum.',
                'price' => 85000.00,
                'duration' => 'Half Yearly',
                'features' => ['Nifty & Bank Nifty index calls', 'Option decay control framework', 'Live volatility guidance throughout trading'],
                'image' => 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=85',
                'icon' => 'zap',
                'status' => 'active',
                'sort_order' => 5,
            ],
        ];

        foreach ($traderServices as $sData) {
            Service::updateOrCreate(['slug' => $sData['slug']], $sData);
        }

        // 3. Services Express Services
        $investorServices = [
            [
                'category_id' => $investorCat->id,
                'name' => 'Delite Long-Term Equity',
                'slug' => 'delite-long-term-equity',
                'short_description' => 'Fundamentally sound equity growth ideas with 1-3 year horizon.',
                'description' => 'Comprehensive fundamental equity research focused on undervalued growth companies with resilient balance sheets.',
                'price' => 75000.00,
                'duration' => 'Half Yearly',
                'features' => ['Quarterly earnings review', 'Risk-adjusted allocation advice', '12-36 months holding horizon'],
                'image' => 'https://images.unsplash.com/photo-1579532537598-459ecdaf39cc?auto=format&fit=crop&w=800&q=85',
                'icon' => 'shield',
                'status' => 'active',
                'sort_order' => 6,
            ],
            [
                'category_id' => $investorCat->id,
                'name' => 'Delite Portfolio Advisory',
                'slug' => 'delite-portfolio-advisory',
                'short_description' => 'Periodic health checks, rebalancing, and risk alignment for your capital.',
                'description' => 'Active portfolio monitoring, asset re-allocation, sector rotation, and risk-adjusted capital preservation.',
                'price' => 85000.00,
                'duration' => 'Half Yearly',
                'features' => ['Custom asset allocation', 'Sector rotation alerts', 'Dedicated portfolio review'],
                'image' => 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=85',
                'icon' => 'layers',
                'status' => 'active',
                'sort_order' => 7,
            ],
            [
                'category_id' => $investorCat->id,
                'name' => 'Delite HNI Wealth Research',
                'slug' => 'delite-hni-wealth-research',
                'short_description' => 'Direct senior analyst advisory for substantial investment portfolios.',
                'description' => 'High-touch research advisory designed exclusively for high-net-worth investors requiring bespoke market insights.',
                'price' => 125000.00,
                'duration' => 'Half Yearly',
                'features' => ['Direct senior analyst access', 'Customized risk management', 'Priority institutional intelligence'],
                'image' => 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=85',
                'icon' => 'award',
                'status' => 'active',
                'sort_order' => 8,
            ],
        ];

        foreach ($investorServices as $sData) {
            Service::updateOrCreate(['slug' => $sData['slug']], $sData);
        }

        // 4. About Sections
        $aboutSections = [
            [
                'title' => 'Our Core Mission',
                'slug' => 'our-core-mission',
                'content' => 'To deliver institutional-quality equity research, transparent market intelligence, and disciplined risk-first advisory to active Indian market participants.',
                'section_type' => 'mission',
                'status' => 'active',
                'sort_order' => 1,
            ],
            [
                'title' => 'SEBI Registered Discipline',
                'slug' => 'sebi-registered-discipline',
                'content' => 'Operating under strict SEBI (Research Analysts) Regulations, 2014, Worth Market Research upholds the highest benchmarks of fiduciary accountability and client privacy.',
                'section_type' => 'compliance',
                'status' => 'active',
                'sort_order' => 2,
            ],
            [
                'title' => 'Client-Centric Philosophy',
                'slug' => 'client-centric-philosophy',
                'content' => 'We reject speculative noise in favor of data-backed conviction, structured position sizing, and actionable trade planning.',
                'section_type' => 'philosophy',
                'status' => 'active',
                'sort_order' => 3,
            ],
        ];

        foreach ($aboutSections as $aData) {
            AboutSection::updateOrCreate(['slug' => $aData['slug']], $aData);
        }

        // 5. Legal & Regulatory Pages
        $legalPages = [
            [
                'page_type' => 'regulatory',
                'title' => 'Disclosure',
                'slug' => 'disclosure',
                'content' => "Worth Market Research provides research and market information in accordance with the applicable regulatory framework. Research views may change when market conditions, company information, or risk factors change.\n\nThe company, its research personnel, or associated persons may have interests in securities discussed in research material where permitted by law. Any material conflict of interest applicable to a recommendation will be disclosed with the relevant report.",
                'version' => '1.0',
                'effective_date' => '2026-01-01',
                'status' => 'published',
            ],
            [
                'page_type' => 'regulatory',
                'title' => 'Investor Charter',
                'slug' => 'investor-charter',
                'content' => "Clients are entitled to fair, transparent, timely, and professional research services. They should receive clear information about service scope, fees, risks, complaint channels, and the limitations of research recommendations.\n\nInvestors should provide accurate KYC and risk-profile information, review all communication carefully, maintain confidentiality of login credentials, and independently assess whether a recommendation is suitable for their objectives and risk appetite.",
                'version' => '1.0',
                'effective_date' => '2026-01-01',
                'status' => 'published',
            ],
            
            [
                'page_type' => 'regulatory',
                'title' => 'Grievance Redressal',
                'slug' => 'grievance-redressal',
                'content' => "Raise your concern first with our support desk at support@worthmarket.com. If the matter remains unresolved, write to the Compliance Officer at compliance@worthmarket.com with your Client ID, contact details, supporting documents, and a clear description of the issue.\n\nWe aim to acknowledge complaints promptly and provide a reasoned response within the timeframe prescribed by applicable regulations. Investors may use the appropriate SEBI grievance platform when an eligible complaint is not resolved satisfactorily.",
                'version' => '1.0',
                'effective_date' => '2026-01-01',
                'status' => 'published',
            ],
            [
                'page_type' => 'regulatory',
                'title' => 'Disclaimer',
                'slug' => 'disclaimer',
                'content' => "Research content is provided for informational and educational purposes and does not guarantee returns. Market prices can move rapidly, and past performance is not indicative of future results.\n\nClients remain responsible for their investment and trading decisions. Consider your financial position, investment objectives, experience, and risk tolerance, and consult an independent professional where necessary.",
                'version' => '1.0',
                'effective_date' => '2026-01-01',
                'status' => 'published',
            ],
            [
                'page_type' => 'regulatory',
                'title' => 'Privacy Policy',
                'slug' => 'privacy-policy',
                'content' => "We may collect identity, contact, KYC, transaction-reference, device, and service-usage information required to onboard clients, provide research services, maintain security, meet legal obligations, and respond to support requests.\n\nInformation is used only for legitimate business, compliance, security, and service-delivery purposes. It may be shared with authorized service providers or regulatory authorities when required, subject to appropriate safeguards. We do not sell personal information.\n\nReasonable technical and organizational safeguards are used to protect data. Clients may contact support@worthmarket.com to request access, correction, or assistance regarding their personal information, subject to legal retention requirements.",
                'version' => '1.0',
                'effective_date' => '2026-01-01',
                'status' => 'published',
            ],
            [
                'page_type' => 'regulatory',
                'title' => 'Refund Policy',
                'slug' => 'refund-policy',
                'content' => "Service fees are charged for access to research services and resources. Before making payment, clients should review the selected service, duration, inclusions, pricing, taxes, and suitability.\n\nRefund requests, where legally permissible, are assessed against the service activation status, resources already delivered, and the written terms accepted at purchase. Approved refunds are processed to the original payment method after required verification.",
                'version' => '1.0',
                'effective_date' => '2026-01-01',
                'status' => 'published',
            ],
            [
                'page_type' => 'regulatory',
                'title' => 'Standard Warning',
                'slug' => 'standard-warning',
                'content' => "Investment in the securities market is subject to market risks. Read all related documents carefully before investing.\n\nRegistration granted by SEBI, enlistment with BSE, and certification from NISM do not guarantee the performance of an intermediary or provide any assurance of returns to investors. Securities quoted are for illustration only and are not recommendatory unless expressly stated in an authorized research report.",
                'version' => '1.0',
                'effective_date' => '2026-01-01',
                'status' => 'published',
            ],
            [
                'page_type' => 'legal',
                'title' => 'Most Important Terms & Conditions (MITC)',
                'slug' => 'mitc',
                'content' => "These Most Important Terms & Conditions ('MITC') set forth the framework governing advisory interactions, service delivery, risk acknowledgment, and dispute resolution between Worth Market Research and the client.",
                'version' => '1.0',
                'effective_date' => '2026-01-01',
                'status' => 'published',
            ],
        ];

        foreach ($legalPages as $lData) {
            LegalPage::updateOrCreate(['slug' => $lData['slug']], $lData);
        }

        // 5. Blog Categories and Blog Posts for Research
        $researchCat = BlogCategory::updateOrCreate(
            ['slug' => 'market-research'],
            [
                'name' => 'Market Research',
                'description' => 'Daily market analysis, technical setups, and sector intelligence.',
                'status' => 'active',
            ]
        );

        $blogPosts = [
            [
                'category_id' => $researchCat->id,
                'title' => 'Market Outlook – High-Conviction Opportunities in 2026',
                'slug' => 'market-outlook-high-conviction-opportunities-2026',
                'excerpt' => 'Daily pre-market reports, deep-dive index setups, and momentum scans delivered directly from our certified research desk.',
                'content' => "<p>Our certified research desk continuously analyzes macroeconomic liquidity flows, institutional activity, and global cues to isolate high-conviction swing and positional setups. In this outlook, we explore the primary drivers for 2026, focusing on infrastructure spending, banking credit expansion, and technology rotation.</p><p>Key focus areas include strict adherence to risk-reward parameters, capital preservation during high volatility regimes, and systematic sector rotation strategies designed for consistent alpha generation.</p>",
                'featured_image' => 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=700&q=85',
                'status' => 'active',
                'published_at' => now()->subDays(2),
            ],
            [
                'category_id' => $researchCat->id,
                'title' => 'Nifty at Key Levels – Technical Structure & Breakout Targets',
                'slug' => 'nifty-at-key-levels-technical-structure-breakout-targets',
                'excerpt' => 'Regular deep-dives into macroeconomic conditions, sector rotations, and breakout setups.',
                'content' => "<p>The headline benchmark index continues to test crucial resistance confluence zones on weekly and monthly timeframes. Analyzing moving average ribbons, volume profile distribution, and open interest concentration reveals decisive inflection zones.</p><p>Traders should observe confirmed price action follow-through above critical swing highs before initiating aggressive long exposures, while trailing stops on active positional holdings to mitigate reversal risk.</p>",
                'featured_image' => 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=85',
                'status' => 'active',
                'published_at' => now()->subDays(4),
            ],
            [
                'category_id' => $researchCat->id,
                'title' => 'Banking & Auto Sector Trends – Where Institutional Capital Is Flowing',
                'slug' => 'banking-auto-sector-trends-institutional-capital-flow',
                'excerpt' => 'Structural multi-month trend analysis across Nifty Bank, Auto, and Capital Goods indices.',
                'content' => "<p>Institutional capital allocations have shown strong divergence across cyclical and defensive sectors. Banking stocks continue to benefit from healthy credit demand and improving asset quality metrics, while auto manufacturing displays robust export recovery.</p><p>Our quantitative momentum models indicate selective mid-cap opportunities within auto ancillaries and specialized NBFCs offering compelling risk-adjusted upside over multi-quarter horizons.</p>",
                'featured_image' => 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=700&q=85',
                'status' => 'active',
                'published_at' => now()->subDays(6),
            ],
        ];

        foreach ($blogPosts as $post) {
            BlogPost::updateOrCreate(['slug' => $post['slug']], $post);
        }
    }
}
