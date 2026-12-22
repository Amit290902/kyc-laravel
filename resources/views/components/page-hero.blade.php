@props(['eyebrow' => null, 'title' => null, 'desc' => null])

@php
    $cleanEyebrow = $eyebrow !== null ? html_entity_decode((string) $eyebrow, ENT_QUOTES | ENT_HTML5, 'UTF-8') : null;
    $cleanTitle = $title !== null ? str_replace('\n', "\n", html_entity_decode((string) $title, ENT_QUOTES | ENT_HTML5, 'UTF-8')) : '';
    $cleanDesc = $desc !== null ? html_entity_decode((string) $desc, ENT_QUOTES | ENT_HTML5, 'UTF-8') : null;
@endphp

<section class="page-hero">
    <div class="wrap">
        @if ($cleanEyebrow)
            <x-eyebrow>{{ $cleanEyebrow }}</x-eyebrow>
        @endif
        <h1>{!! nl2br(e($cleanTitle)) !!}</h1>
        @if ($cleanDesc)
            <p>{{ $cleanDesc }}</p>
        @endif
    </div>
</section>
