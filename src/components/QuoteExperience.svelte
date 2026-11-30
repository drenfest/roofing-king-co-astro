<script lang="ts">
  import { onMount } from 'svelte';
  import ContactActions from './ContactActions.svelte';
  import contact from '../data/project-contact.json';
  // Delivery is not configured: every production quote path offers real contact
  // actions instead of collecting details in a preview-only form. inlineActions
  // remains an accepted legacy prop, but these choices must always be available.
  let { showInlineForm = true, inlineHeading = true }: {modalDescription?:string;showRating?:boolean;showInlineForm?:boolean;inlineHeading?:boolean;inlineActions?:boolean} = $props();
  let dialog: HTMLDialogElement;
  let trigger: HTMLElement | null = null;
  function close() { dialog.close(); }
  function restore() {
    document.body.classList.remove('rk-modal-open');
    // The mobile-menu quote link becomes hidden when its menu closes.
    const visible=trigger?.getClientRects().length&&getComputedStyle(trigger).visibility==='visible'&&!trigger.closest('[inert]');
    const target=visible?trigger:document.querySelector<HTMLButtonElement>('.rk-nav-toggle');
    target?.focus();
  }
  onMount(() => {
    const open = (event: MouseEvent) => {
      const target = (event.target as Element).closest<HTMLElement>('[data-quote-open]');
      if (!target) return;
      event.preventDefault(); trigger = target; dialog.showModal(); document.body.classList.add('rk-modal-open');
    };
    document.addEventListener('click', open);
    return () => { document.removeEventListener('click', open); document.body.classList.remove('rk-modal-open'); };
  });
</script>
{#if showInlineForm}<div id="quote-form" class="rk-quote-card" data-contact-mode="direct"><ContactActions showIntro={inlineHeading}/></div>{/if}
<dialog class="rk-native-quote-dialog" bind:this={dialog} aria-labelledby="quote-dialog-title" onclose={restore} onclick={event => { if (event.target === dialog) close(); }}>
  <div class="rk-modal-panel">
    <button class="rk-modal-close" type="button" aria-label="Close quote options" onclick={close}>×</button>
    <div class="rk-modal-intro"><p class="rk-home-eyebrow">Roof King &amp; Restoration</p><h2 id="quote-dialog-title">Get a free quote</h2><p>{contact.description}</p></div>
    <div><ContactActions showIntro={false}/></div>
  </div>
</dialog>

<style>
 .rk-quote-card{min-width:0;padding:clamp(1.25rem,3vw,2rem);background:#fcfaf5;color:#242321;border-top:3px solid #fe6600;border-radius:3px;}
 :global(body .rk-quote-card .rk-contact-actions){padding:0;border:0;margin:0;background:transparent;}
 :global(body .rk-landing-estimate .rk-quote-strip-inner){align-items:center;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(2rem,5vw,4.5rem);}
 :global(body .rk-landing-estimate .rk-estimate-contact){display:flex;align-items:center;flex-wrap:wrap;gap:1.5rem;margin-top:1.75rem;}
 @media(max-width:800px){:global(body .rk-landing-estimate .rk-quote-strip-inner){grid-template-columns:minmax(0,1fr);gap:2rem;}}
 :global(body .rk-native-quote-dialog){width:min(720px,calc(100% - 2rem));}
 :global(body .rk-native-quote-dialog .rk-modal-panel){display:block;padding:2rem;}
 :global(body .rk-native-quote-dialog .rk-modal-panel > div){min-width:0;}
 @media(max-width:800px){:global(body .rk-native-quote-dialog .rk-modal-panel){padding:1.25rem;}}
</style>
