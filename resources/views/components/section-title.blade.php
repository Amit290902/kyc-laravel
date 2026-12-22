@props([
    'eyebrow',
    'title',
    'subtitle' => null,
    'action' => null,
    'actionHref' => '/services/money-mantra'
])

<div class="section-heading">
    <div>
        <x-eyebrow>{{ $eyebrow }}</x-eyebrow>
        <h2>{!! nl2br(e(str_replace('\n', "\n", html_entity_decode((string) $title, ENT_QUOTES | ENT_HTML5, 'UTF-8')))) !!}</h2>
        @if ($subtitle)
            <p>{{ html_entity_decode((string) $subtitle, ENT_QUOTES | ENT_HTML5, 'UTF-8') }}</p>
        @endif
    </div>
    @if ($action)
        <a href="{{ $actionHref }}" class="text-link">
            {{ $action }} <x-arrow />
        </a>
    @endif
</div>
