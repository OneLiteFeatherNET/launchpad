<script setup lang="ts">
import {definePageMeta} from "#imports";
// The German notice always links to the German page. The link checker lists unprefixed
// routes only, so the locale path is kept in one constant.
const threatLandscapePage = '/de/threat-landscape'
const { t, locale } = useI18n()

definePageMeta({
  title: 'blog.privacy.title',
});

usePageSeo({
  // Without this, usePageSeo falls back to the site name and overwrites
  // <title>, og:title and twitter:title with it — the definePageMeta title
  // above never reaches any of the three.
  title: t('blog.privacy.title'),
  description: t('blog.privacy.description'),
  robots: 'noindex, follow',
})

useBreadcrumbs(() => [
  { name: t('navigation.home'), url: `/${locale.value}` }, { name: t('blog.privacy.title') }
])
</script>

<template>
  <div class="container mx-auto py-4">
    <!--
      The text below is German regardless of the route prefix, so it says so.
      Under strategy: 'prefix' this page is also served at /en/privacy, where
      the layout sets <html lang="en-US"> — without this, a screen reader
      reads several thousand words of German with an English pronunciation
      engine (WCAG 3.1.2).

      This declares the language of the bytes being served; it does not decide
      whether an English translation should exist. That is SEC-05 / PR-03.
    -->
    <div lang="de" class="mx-auto max-w-4xl px-4 py-8 text-body-large text-on-surface">
      <h1 class="mb-2 text-display-small font-bold text-on-surface">Datenschutzerklärung</h1>
      <p class="mb-6 text-body-medium text-on-surface-variant">Stand: 5. Dezember 2026</p>

      <h2 class="mb-4 text-title-large text-on-surface">Inhaltsübersicht</h2>
      <ul class="index mb-8 space-y-1">
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m3">Verantwortlicher</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#mOverview">Übersicht der Verarbeitungen</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m2427">Maßgebliche Rechtsgrundlagen</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m27">Sicherheitsmaßnahmen</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m25">Übermittlung von personenbezogenen Daten</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m24">Internationale Datentransfers</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m12">Allgemeine Informationen zur Datenspeicherung und Löschung</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m10">Rechte der betroffenen Personen</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m225">Bereitstellung des Onlineangebots und Webhosting</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m134">Einsatz von Cookies</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m104">Blogs und Publikationsmedien</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m182">Kontakt- und Anfrageverwaltung</a></li>
        <li><a class="index-link text-primary underline underline-offset-2 hover:decoration-2" href="#m263">Webanalyse, Monitoring und Optimierung</a></li>
        <li>
          <a
            class="index-link text-primary underline underline-offset-2 hover:decoration-2"
            href="#mHoneypot"
          >Honeypot und Bedrohungslage</a>
        </li>
      </ul>

      <section class="mb-10">
        <h2 id="m3" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Verantwortlicher</h2>
        <p class="mb-3 leading-relaxed">
          Phillipp Glanz<br>
          Geisinger Straße, 6<br>
          71634, Ludwigsburg, Deutschland
        </p>
        <p class="mb-3 leading-relaxed">
          E-Mail-Adresse: <a href="mailto:contact@onelitefeather.net" class="text-primary underline underline-offset-2 hover:decoration-2">contact@onelitefeather.net</a>
        </p>
      </section>

      <section class="mb-10">
        <h2 id="mOverview" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Übersicht der Verarbeitungen</h2>
        <p class="mb-4 leading-relaxed">Die nachfolgende Übersicht fasst die Arten der verarbeiteten Daten und die Zwecke ihrer Verarbeitung zusammen und verweist auf die betroffenen Personen.</p>

        <h3 class="mb-2 text-title-medium text-on-surface-variant">Arten der verarbeiteten Daten</h3>
        <ul class="list-disc pl-5 mb-4 space-y-1">
          <li>Bestandsdaten.</li>
          <li>Kontaktdaten.</li>
          <li>Inhaltsdaten.</li>
          <li>Nutzungsdaten.</li>
          <li>Meta-, Kommunikations- und Verfahrensdaten.</li>
          <li>Protokolldaten.</li>
        </ul>

        <h3 class="mb-2 text-title-medium text-on-surface-variant">Kategorien betroffener Personen</h3>
        <ul class="list-disc pl-5 mb-4 space-y-1">
          <li>Kommunikationspartner.</li>
          <li>Nutzer.</li>
        </ul>

        <h3 class="mb-2 text-title-medium text-on-surface-variant">Zwecke der Verarbeitung</h3>
        <ul class="list-disc pl-5 mb-4 space-y-1">
          <li>Kommunikation.</li>
          <li>Sicherheitsmaßnahmen.</li>
          <li>Reichweitenmessung.</li>
          <li>Organisations- und Verwaltungsverfahren.</li>
          <li>Feedback.</li>
          <li>Profile mit nutzerbezogenen Informationen.</li>
          <li>Bereitstellung unseres Onlineangebotes und Nutzerfreundlichkeit.</li>
          <li>Informationstechnische Infrastruktur.</li>
        </ul>
      </section>
      <section class="mb-10">
        <h2 id="m2427" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Maßgebliche Rechtsgrundlagen</h2>
        <p class="mb-4 leading-relaxed"><strong class="font-medium">Maßgebliche Rechtsgrundlagen nach der DSGVO: </strong>Im Folgenden erhalten Sie eine Übersicht der Rechtsgrundlagen der DSGVO, auf deren Basis wir personenbezogene Daten verarbeiten. Bitte nehmen Sie zur Kenntnis, dass neben den Regelungen der DSGVO nationale Datenschutzvorgaben in Ihrem bzw. unserem Wohn- oder Sitzland gelten können. Sollten ferner im Einzelfall speziellere Rechtsgrundlagen maßgeblich sein, teilen wir Ihnen diese in der Datenschutzerklärung mit.</p>

        <ul class="mb-4 space-y-3">
          <li><strong class="font-medium">Einwilligung (Art. 6 Abs. 1 S. 1 lit. a) DSGVO)</strong> - Die betroffene Person hat ihre Einwilligung in die Verarbeitung der sie betreffenden personenbezogenen Daten für einen spezifischen Zweck oder mehrere bestimmte Zwecke gegeben.</li>
          <li><strong class="font-medium">Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO)</strong> - Die Verarbeitung ist für die Erfüllung eines Vertrags, dessen Vertragspartei die betroffene Person ist, oder zur Durchführung vorvertraglicher Maßnahmen erforderlich, die auf Anfrage der betroffenen Person erfolgen.</li>
          <li><strong class="font-medium">Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO)</strong> - die Verarbeitung ist zur Wahrung der berechtigten Interessen des Verantwortlichen oder eines Dritten notwendig, vorausgesetzt, dass die Interessen, Grundrechte und Grundfreiheiten der betroffenen Person, die den Schutz personenbezogener Daten verlangen, nicht überwiegen.</li>
        </ul>

        <p class="mb-4 leading-relaxed"><strong class="font-medium">Nationale Datenschutzregelungen in Deutschland: </strong>Zusätzlich zu den Datenschutzregelungen der DSGVO gelten nationale Regelungen zum Datenschutz in Deutschland. Hierzu gehört insbesondere das Gesetz zum Schutz vor Missbrauch personenbezogener Daten bei der Datenverarbeitung (Bundesdatenschutzgesetz – BDSG). Das BDSG enthält insbesondere Spezialregelungen zum Recht auf Auskunft, zum Recht auf Löschung, zum Widerspruchsrecht, zur Verarbeitung besonderer Kategorien personenbezogener Daten, zur Verarbeitung für andere Zwecke und zur Übermittlung sowie automatisierten Entscheidungsfindung im Einzelfall einschließlich Profiling. Ferner können Landesdatenschutzgesetze der einzelnen Bundesländer zur Anwendung gelangen.</p>

        <p class="mb-4 leading-relaxed"><strong class="font-medium">Hinweis auf Geltung DSGVO und Schweizer DSG: </strong>Diese Datenschutzhinweise dienen sowohl der Informationserteilung nach dem Schweizer DSG als auch nach der Datenschutzgrundverordnung (DSGVO). Aus diesem Grund bitten wir Sie zu beachten, dass aufgrund der breiteren räumlichen Anwendung und Verständlichkeit die Begriffe der DSGVO verwendet werden. Insbesondere statt der im Schweizer DSG verwendeten Begriffe „Bearbeitung" von „Personendaten", "überwiegendes Interesse" und "besonders schützenswerte Personendaten" werden die in der DSGVO verwendeten Begriffe „Verarbeitung" von „personenbezogenen Daten" sowie "berechtigtes Interesse" und "besondere Kategorien von Daten" verwendet. Die gesetzliche Bedeutung der Begriffe wird jedoch im Rahmen der Geltung des Schweizer DSG weiterhin nach dem Schweizer DSG bestimmt.</p>
      </section>


      <section class="mb-10">
        <h2 id="m27" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Sicherheitsmaßnahmen</h2>
        <p class="mb-4 leading-relaxed">Wir treffen nach Maßgabe der gesetzlichen Vorgaben unter Berücksichtigung des Stands der Technik, der Implementierungskosten und der Art, des Umfangs, der Umstände und der Zwecke der Verarbeitung sowie der unterschiedlichen Eintrittswahrscheinlichkeiten und des Ausmaßes der Bedrohung der Rechte und Freiheiten natürlicher Personen geeignete technische und organisatorische Maßnahmen, um ein dem Risiko angemessenes Schutzniveau zu gewährleisten.</p>
        <p class="mb-4 leading-relaxed">Zu den Maßnahmen gehören insbesondere die Sicherung der Vertraulichkeit, Integrität und Verfügbarkeit von Daten durch Kontrolle des physischen und elektronischen Zugangs zu den Daten als auch des sie betreffenden Zugriffs, der Eingabe, der Weitergabe, der Sicherung der Verfügbarkeit und ihrer Trennung. Des Weiteren haben wir Verfahren eingerichtet, die eine Wahrnehmung von Betroffenenrechten, die Löschung von Daten und Reaktionen auf die Gefährdung der Daten gewährleisten. Ferner berücksichtigen wir den Schutz personenbezogener Daten bereits bei der Entwicklung bzw. Auswahl von Hardware, Software sowie Verfahren entsprechend dem Prinzip des Datenschutzes, durch Technikgestaltung und durch datenschutzfreundliche Voreinstellungen.</p>
      </section>
      <section class="mb-10">
        <h2 id="m25" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Übermittlung von personenbezogenen Daten</h2>
        <p class="mb-4 leading-relaxed">Im Rahmen unserer Verarbeitung von personenbezogenen Daten kommt es vor, dass diese an andere Stellen, Unternehmen, rechtlich selbstständige Organisationseinheiten oder Personen übermittelt beziehungsweise ihnen gegenüber offengelegt werden. Zu den Empfängern dieser Daten können z. B. mit IT-Aufgaben beauftragte Dienstleister gehören oder Anbieter von Diensten und Inhalten, die in eine Website eingebunden sind. In solchen Fällen beachten wir die gesetzlichen Vorgaben und schließen insbesondere entsprechende Verträge bzw. Vereinbarungen, die dem Schutz Ihrer Daten dienen, mit den Empfängern Ihrer Daten ab.</p>
      </section>

      <section class="mb-10">
        <h2 id="m24" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Internationale Datentransfers</h2>
        <p class="mb-4 leading-relaxed">Datenverarbeitung in Drittländern: Sofern wir Daten in ein Drittland (d. h. außerhalb der Europäischen Union (EU) oder des Europäischen Wirtschaftsraums (EWR)) übermitteln oder dies im Rahmen der Nutzung von Diensten Dritter oder der Offenlegung bzw. Übermittlung von Daten an andere Personen, Stellen oder Unternehmen geschieht (was erkennbar wird anhand der Postadresse des jeweiligen Anbieters oder wenn in der Datenschutzerklärung ausdrücklich auf den Datentransfer in Drittländer hingewiesen wird), erfolgt dies stets im Einklang mit den gesetzlichen Vorgaben.</p>
        <p class="mb-4 leading-relaxed">Für Datenübermittlungen in die USA stützen wir uns vorrangig auf das Data Privacy Framework (DPF), welches durch einen Angemessenheitsbeschluss der EU-Kommission vom 10.07.2023 als sicherer Rechtsrahmen anerkannt wurde. Zusätzlich haben wir mit den jeweiligen Anbietern Standardvertragsklauseln abgeschlossen, die den Vorgaben der EU-Kommission entsprechen und vertragliche Verpflichtungen zum Schutz Ihrer Daten festlegen.</p>
        <p class="mb-4 leading-relaxed">Diese zweifache Absicherung gewährleistet einen umfassenden Schutz Ihrer Daten: Das DPF bildet die primäre Schutzebene, während die Standardvertragsklauseln als zusätzliche Sicherheit dienen. Sollten sich Änderungen im Rahmen des DPF ergeben, greifen die Standardvertragsklauseln als zuverlässige Rückfalloption ein. So stellen wir sicher, dass Ihre Daten auch bei etwaigen politischen oder rechtlichen Veränderungen stets angemessen geschützt bleiben.</p>
        <p class="mb-4 leading-relaxed">Bei den einzelnen Diensteanbietern informieren wir Sie darüber, ob sie nach dem DPF zertifiziert sind und ob Standardvertragsklauseln vorliegen. Weitere Informationen zum DPF und eine Liste der zertifizierten Unternehmen finden Sie auf der Website des US-Handelsministeriums unter <a href="https://www.dataprivacyframework.gov/" target="_blank" rel="noopener noreferrer" class="text-primary underline underline-offset-2 hover:decoration-2">https://www.dataprivacyframework.gov/</a> (in englischer Sprache).</p>
        <p class="mb-4 leading-relaxed">Für Datenübermittlungen in andere Drittländer gelten entsprechende Sicherheitsmaßnahmen, insbesondere Standardvertragsklauseln, ausdrückliche Einwilligungen oder gesetzlich erforderliche Übermittlungen. Informationen zu Drittlandtransfers und geltenden Angemessenheitsbeschlüssen können Sie dem Informationsangebot der EU-Kommission entnehmen: <a href="https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection_en?prefLang=de" target="_blank" rel="noopener noreferrer" class="text-primary underline underline-offset-2 hover:decoration-2">https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection_en?prefLang=de.</a></p>
      </section>

      <section class="mb-10">
        <h2 id="m12" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Allgemeine Informationen zur Datenspeicherung und Löschung</h2>
        <p class="mb-4 leading-relaxed">Wir löschen personenbezogene Daten, die wir verarbeiten, gemäß den gesetzlichen Bestimmungen, sobald die zugrundeliegenden Einwilligungen widerrufen werden oder keine weiteren rechtlichen Grundlagen für die Verarbeitung bestehen. Dies betrifft Fälle, in denen der ursprüngliche Verarbeitungszweck entfällt oder die Daten nicht mehr benötigt werden. Ausnahmen von dieser Regelung bestehen, wenn gesetzliche Pflichten oder besondere Interessen eine längere Aufbewahrung oder Archivierung der Daten erfordern.</p>
        <p class="mb-4 leading-relaxed">Insbesondere müssen Daten, die aus handels- oder steuerrechtlichen Gründen aufbewahrt werden müssen oder deren Speicherung notwendig ist zur Rechtsverfolgung oder zum Schutz der Rechte anderer natürlicher oder juristischer Personen, entsprechend archiviert werden.</p>
        <p class="mb-4 leading-relaxed">Unsere Datenschutzhinweise enthalten zusätzliche Informationen zur Aufbewahrung und Löschung von Daten, die speziell für bestimmte Verarbeitungsprozesse gelten.</p>
        <p class="mb-4 leading-relaxed">Bei mehreren Angaben zur Aufbewahrungsdauer oder Löschungsfristen eines Datums, ist stets die längste Frist maßgeblich.</p>
        <p class="mb-4 leading-relaxed">Beginnt eine Frist nicht ausdrücklich zu einem bestimmten Datum und beträgt sie mindestens ein Jahr, so startet sie automatisch am Ende des Kalenderjahres, in dem das fristauslösende Ereignis eingetreten ist. Im Fall laufender Vertragsverhältnisse, in deren Rahmen Daten gespeichert werden, ist das fristauslösende Ereignis der Zeitpunkt des Wirksamwerdens der Kündigung oder sonstige Beendigung des Rechtsverhältnisses.</p>
        <p class="mb-4 leading-relaxed">Daten, die nicht mehr für den ursprünglich vorgesehenen Zweck, sondern aufgrund gesetzlicher Vorgaben oder anderer Gründe aufbewahrt werden, verarbeiten wir ausschließlich zu den Gründen, die ihre Aufbewahrung rechtfertigen.</p>
        <p class="mb-4 leading-relaxed"><strong class="font-medium">Weitere Hinweise zu Verarbeitungsprozessen, Verfahren und Diensten:</strong></p>
        <ul class="list-disc pl-5 mb-6 space-y-2">
          <li>
            <strong class="font-medium">Aufbewahrung und Löschung von Daten: </strong>Die folgenden allgemeinen Fristen gelten für die Aufbewahrung und Archivierung nach deutschem Recht:
            <ul class="list-disc pl-5 mt-2 mb-2 space-y-1 text-on-surface-variant">
              <li>10 Jahre - Aufbewahrungsfrist für Bücher und Aufzeichnungen, Jahresabschlüsse, Inventare, Lageberichte, Eröffnungsbilanz sowie die zu ihrem Verständnis erforderlichen Arbeitsanweisungen und sonstigen Organisationsunterlagen (§ 147 Abs. 1 Nr. 1 i.V.m. Abs. 3 AO, § 14b Abs. 1 UStG, § 257 Abs. 1 Nr. 1 i.V.m. Abs. 4 HGB).</li>
              <li>8 Jahre - Buchungsbelege, wie z. B. Rechnungen und Kostenbelege (§ 147 Abs. 1 Nr. 4 und 4a i.V.m. Abs. 3 Satz 1 AO sowie § 257 Abs. 1 Nr. 4 i.V.m. Abs. 4 HGB).</li>
              <li>6 Jahre - Übrige Geschäftsunterlagen: empfangene Handels- oder Geschäftsbriefe, Wiedergaben der abgesandten Handels- oder Geschäftsbriefe, sonstige Unterlagen, soweit sie für die Besteuerung von Bedeutung sind, z. B. Stundenlohnzettel, Betriebsabrechnungsbögen, Kalkulationsunterlagen, Preisauszeichnungen, aber auch Lohnabrechnungsunterlagen, soweit sie nicht bereits Buchungsbelege sind und Kassenstreifen (§ 147 Abs. 1 Nr. 2, 3, 5 i.V.m. Abs. 3 AO, § 257 Abs. 1 Nr. 2 u. 3 i.V.m. Abs. 4 HGB).</li>
              <li>3 Jahre - Daten, die erforderlich sind, um potenzielle Gewährleistungs- und Schadensersatzansprüche oder ähnliche vertragliche Ansprüche und Rechte zu berücksichtigen sowie damit verbundene Anfragen zu bearbeiten, basierend auf früheren Geschäftserfahrungen und üblichen Branchenpraktiken, werden für die Dauer der regulären gesetzlichen Verjährungsfrist von drei Jahren gespeichert (§§ 195, 199 BGB).</li>
            </ul>
          </li>
        </ul>
      </section>

      <section class="mb-10">
        <h2 id="m10" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Rechte der betroffenen Personen</h2>
        <p class="mb-4 leading-relaxed">Rechte der betroffenen Personen aus der DSGVO: Ihnen stehen als Betroffene nach der DSGVO verschiedene Rechte zu, die sich insbesondere aus Art. 15 bis 21 DSGVO ergeben:</p>
        <ul class="list-disc pl-5 mb-4 space-y-2">
          <li class="mb-2"><strong class="font-medium">Widerspruchsrecht: </strong>Sie haben das Recht, aus Gründen, die sich aus Ihrer besonderen Situation ergeben, jederzeit gegen die Verarbeitung der Sie betreffenden personenbezogenen Daten, die aufgrund von Art. 6 Abs. 1 lit. e oder f DSGVO erfolgt, Widerspruch einzulegen; dies gilt auch für ein auf diese Bestimmungen gestütztes Profiling. Werden die Sie betreffenden personenbezogenen Daten verarbeitet, um Direktwerbung zu betreiben, haben Sie das Recht, jederzeit Widerspruch gegen die Verarbeitung der Sie betreffenden personenbezogenen Daten zum Zwecke derartiger Werbung einzulegen; dies gilt auch für das Profiling, soweit es mit solcher Direktwerbung in Verbindung steht.</li>
          <li class="mb-2"><strong class="font-medium">Widerrufsrecht bei Einwilligungen:</strong> Sie haben das Recht, erteilte Einwilligungen jederzeit zu widerrufen.</li>
          <li class="mb-2"><strong class="font-medium">Auskunftsrecht:</strong> Sie haben das Recht, eine Bestätigung darüber zu verlangen, ob betreffende Daten verarbeitet werden und auf Auskunft über diese Daten sowie auf weitere Informationen und Kopie der Daten entsprechend den gesetzlichen Vorgaben.</li>
          <li class="mb-2"><strong class="font-medium">Recht auf Berichtigung:</strong> Sie haben entsprechend den gesetzlichen Vorgaben das Recht, die Vervollständigung der Sie betreffenden Daten oder die Berichtigung der Sie betreffenden unrichtigen Daten zu verlangen.</li>
          <li class="mb-2"><strong class="font-medium">Recht auf Löschung und Einschränkung der Verarbeitung:</strong> Sie haben nach Maßgabe der gesetzlichen Vorgaben das Recht, zu verlangen, dass Sie betreffende Daten unverzüglich gelöscht werden, bzw. alternativ nach Maßgabe der gesetzlichen Vorgaben eine Einschränkung der Verarbeitung der Daten zu verlangen.</li>
          <li class="mb-2"><strong class="font-medium">Recht auf Datenübertragbarkeit:</strong> Sie haben das Recht, Sie betreffende Daten, die Sie uns bereitgestellt haben, nach Maßgabe der gesetzlichen Vorgaben in einem strukturierten, gängigen und maschinenlesbaren Format zu erhalten oder deren Übermittlung an einen anderen Verantwortlichen zu fordern.</li>
          <li class="mb-2"><strong class="font-medium">Beschwerde bei Aufsichtsbehörde:</strong> Sie haben unbeschadet eines anderweitigen verwaltungsrechtlichen oder gerichtlichen Rechtsbehelfs das Recht auf Beschwerde bei einer Aufsichtsbehörde, insbesondere in dem Mitgliedstaat ihres gewöhnlichen Aufenthaltsorts, ihres Arbeitsplatzes oder des Orts des mutmaßlichen Verstoßes, wenn Sie der Ansicht sind, dass die Verarbeitung der Sie betreffenden personenbezogenen Daten gegen die Vorgaben der DSGVO verstößt.</li>
        </ul>
      </section>

      <section class="mb-10">
        <h2 id="m225" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Bereitstellung des Onlineangebots und Webhosting</h2>
        <p class="mb-4 leading-relaxed">Wir verarbeiten die Daten der Nutzer, um ihnen unsere Online-Dienste zur Verfügung stellen zu können. Zu diesem Zweck verarbeiten wir die IP-Adresse des Nutzers, die notwendig ist, um die Inhalte und Funktionen unserer Online-Dienste an den Browser oder das Endgerät der Nutzer zu übermitteln.</p>
        <ul class="mb-4 space-y-2">
          <li><strong class="font-medium">Verarbeitete Datenarten:</strong> Nutzungsdaten (z. B. Seitenaufrufe und Verweildauer, Klickpfade, Nutzungsintensität und -frequenz, verwendete Gerätetypen und Betriebssysteme, Interaktionen mit Inhalten und Funktionen); Meta-, Kommunikations- und Verfahrensdaten (z. B. IP-Adressen, Zeitangaben, Identifikationsnummern, beteiligte Personen). Protokolldaten (z. B. Logfiles betreffend Logins oder den Abruf von Daten oder Zugriffszeiten.).</li>
          <li><strong class="font-medium">Betroffene Personen:</strong> Nutzer (z. B. Webseitenbesucher, Nutzer von Onlinediensten).</li>
          <li><strong class="font-medium">Zwecke der Verarbeitung:</strong> Bereitstellung unseres Onlineangebotes und Nutzerfreundlichkeit; Informationstechnische Infrastruktur (Betrieb und Bereitstellung von Informationssystemen und technischen Geräten (Computer, Server etc.)). Sicherheitsmaßnahmen.</li>
          <li><strong class="font-medium">Aufbewahrung und Löschung:</strong> Löschung entsprechend Angaben im Abschnitt "Allgemeine Informationen zur Datenspeicherung und Löschung".</li>
          <li><strong class="font-medium">Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
        </ul>
        <p class="mb-4 leading-relaxed"><strong class="font-medium">Weitere Hinweise zu Verarbeitungsprozessen, Verfahren und Diensten:</strong></p>
        <ul class="mb-4 space-y-3">
          <li><strong class="font-medium">Erhebung von Zugriffsdaten und Logfiles: </strong>Der Zugriff auf unser Onlineangebot wird in Form von sogenannten "Server-Logfiles" protokolliert. Zu den Serverlogfiles können die Adresse und der Name der abgerufenen Webseiten und Dateien, Datum und Uhrzeit des Abrufs, übertragene Datenmengen, Meldung über erfolgreichen Abruf, Browsertyp nebst Version, das Betriebssystem des Nutzers, Referrer URL (die zuvor besuchte Seite) und im Regelfall IP-Adressen und der anfragende Provider gehören. Die Serverlogfiles können zum einen zu Sicherheitszwecken eingesetzt werden, z. B. um eine Überlastung der Server zu vermeiden (insbesondere im Fall von missbräuchlichen Angriffen, sogenannten DDoS-Attacken), und zum anderen, um die Auslastung der Server und ihre Stabilität sicherzustellen; <strong class="font-medium">Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO). <strong class="font-medium">Löschung von Daten:</strong> Logfile-Informationen werden für die Dauer von maximal 30 Tagen gespeichert und danach gelöscht oder anonymisiert. Daten, deren weitere Aufbewahrung zu Beweiszwecken erforderlich ist, sind bis zur endgültigen Klärung des jeweiligen Vorfalls von der Löschung ausgenommen.</li>
          <li><strong class="font-medium">Content-Delivery-Network: </strong>Wir setzen ein "Content-Delivery-Network" (CDN) ein. Ein CDN ist ein Dienst, mit dessen Hilfe Inhalte eines Onlineangebotes, insbesondere große Mediendateien, wie Grafiken oder Programm-Skripte, mit Hilfe regional verteilter und über das Internet verbundener Server schneller und sicherer ausgeliefert werden können; <strong class="font-medium">Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
        </ul>
      </section>
      <section class="mb-10">
        <h2 id="m134" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Einsatz von Cookies</h2>
        <p class="mb-4 leading-relaxed">Unter dem Begriff „Cookies" werden Funktionen, die Informationen auf Endgeräten der Nutzer speichern und aus ihnen auslesen, verstanden. Cookies können ferner in Bezug auf unterschiedliche Anliegen Einsatz finden, etwa zu Zwecken der Funktionsfähigkeit, der Sicherheit und des Komforts von Onlineangeboten sowie der Erstellung von Analysen der Besucherströme. Wir verwenden Cookies gemäß den gesetzlichen Vorschriften. Dazu holen wir, wenn erforderlich, vorab die Zustimmung der Nutzer ein. Ist eine Zustimmung nicht notwendig, setzen wir auf unsere berechtigten Interessen. Dies gilt, wenn das Speichern und Auslesen von Informationen unerlässlich ist, um ausdrücklich angeforderte Inhalte und Funktionen bereitstellen zu können. Dazu zählen etwa die Speicherung von Einstellungen sowie die Sicherstellung der Funktionalität und Sicherheit unseres Onlineangebots. Die Einwilligung kann jederzeit widerrufen werden. Wir informieren klar über deren Umfang und welche Cookies genutzt werden.</p>

        <p class="mb-4 leading-relaxed"><strong class="font-medium">Hinweise zu datenschutzrechtlichen Rechtsgrundlagen: </strong>Ob wir personenbezogene Daten mithilfe von Cookies verarbeiten, hängt von einer Einwilligung ab. Liegt eine Einwilligung vor, dient sie als Rechtsgrundlage. Ohne Einwilligung stützen wir uns auf unsere berechtigten Interessen, die vorstehend in diesem Abschnitt und im Kontext der jeweiligen Dienste und Verfahren erläutert sind.</p>

        <p class="mb-4 leading-relaxed"><strong class="font-medium">Speicherdauer: </strong>Im Hinblick auf die Speicherdauer werden die folgenden Arten von Cookies unterschieden:</p>

        <ul class="list-disc pl-5 mb-4 space-y-2">
          <li><strong class="font-medium">Temporäre Cookies (auch: Session- oder Sitzungscookies):</strong> Temporäre Cookies werden spätestens gelöscht, nachdem ein Nutzer ein Onlineangebot verlassen und sein Endgerät (z. B. Browser oder mobile Applikation) geschlossen hat.</li>
          <li><strong class="font-medium">Permanente Cookies:</strong> Permanente Cookies bleiben auch nach dem Schließen des Endgeräts gespeichert. So können beispielsweise der Log-in-Status gespeichert und bevorzugte Inhalte direkt angezeigt werden, wenn der Nutzer eine Website erneut besucht. Ebenso können die mithilfe von Cookies erhobenen Nutzerdaten zur Reichweitenmessung Verwendung finden. Sofern wir Nutzern keine expliziten Angaben zur Art und Speicherdauer von Cookies mitteilen (z. B. im Rahmen der Einholung der Einwilligung), sollten sie davon ausgehen, dass diese permanent sind und die Speicherdauer bis zu zwei Jahre betragen kann.</li>
        </ul>

        <p class="mb-4 leading-relaxed"><strong class="font-medium">Allgemeine Hinweise zum Widerruf und Widerspruch (Opt-out): </strong>Nutzer können die von ihnen abgegebenen Einwilligungen jederzeit widerrufen und zudem einen Widerspruch gegen die Verarbeitung entsprechend den gesetzlichen Vorgaben, auch mittels der Privatsphäre-Einstellungen ihres Browsers, erklären.</p>

        <ul class="mb-4 space-y-2">
          <li><strong class="font-medium">Verarbeitete Datenarten:</strong> Meta-, Kommunikations- und Verfahrensdaten (z. B. IP-Adressen, Zeitangaben, Identifikationsnummern, beteiligte Personen).</li>
          <li><strong class="font-medium">Betroffene Personen:</strong> Nutzer (z. B. Webseitenbesucher, Nutzer von Onlinediensten).</li>
          <li><strong class="font-medium">Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO). Einwilligung (Art. 6 Abs. 1 S. 1 lit. a) DSGVO).</li>
        </ul>

        <p class="mb-4 leading-relaxed"><strong class="font-medium">Weitere Hinweise zu Verarbeitungsprozessen, Verfahren und Diensten:</strong></p>

        <ul class="mb-4 space-y-3">
          <li><strong class="font-medium">Verarbeitung von Cookie-Daten auf Grundlage einer Einwilligung: </strong>Wir setzen eine Einwilligungs-Management-Lösung ein, bei der die Einwilligung der Nutzer zur Verwendung von Cookies oder zu den im Rahmen der Einwilligungs-Management-Lösung genannten Verfahren und Anbietern eingeholt wird. Dieses Verfahren dient der Einholung, Protokollierung, Verwaltung und dem Widerruf von Einwilligungen, insbesondere bezogen auf den Einsatz von Cookies und vergleichbaren Technologien, die zur Speicherung, zum Auslesen und zur Verarbeitung von Informationen auf den Endgeräten der Nutzer eingesetzt werden. Im Rahmen dieses Verfahrens werden die Einwilligungen der Nutzer für die Nutzung von Cookies und die damit verbundenen Verarbeitungen von Informationen, einschließlich der im Einwilligungs-Management-Verfahren genannten spezifischen Verarbeitungen und Anbieter, eingeholt. Die Nutzer haben zudem die Möglichkeit, ihre Einwilligungen zu verwalten und zu widerrufen. Die Einwilligungserklärungen werden gespeichert, um eine erneute Abfrage zu vermeiden und den Nachweis der Einwilligung gemäß der gesetzlichen Anforderungen führen zu können. Die Speicherung erfolgt serverseitig und/oder in einem Cookie (sogenanntes Opt-In-Cookie) oder mittels vergleichbarer Technologien, um die Einwilligung einem spezifischen Nutzer oder dessen Gerät zuordnen zu können. Sofern keine spezifischen Angaben zu den Anbietern von Einwilligungs-Management-Diensten vorliegen, gelten folgende allgemeine Hinweise: Die Dauer der Speicherung der Einwilligung beträgt bis zu zwei Jahre. Dabei wird ein pseudonymer Nutzer-Identifikator erstellt, der zusammen mit dem Zeitpunkt der Einwilligung, den Angaben zum Umfang der Einwilligung (z. B. betreffende Kategorien von Cookies und/oder Diensteanbieter) sowie Informationen über den Browser, das System und das verwendete Endgerät gespeichert wird; <strong class="font-medium">Rechtsgrundlagen:</strong> Einwilligung (Art. 6 Abs. 1 S. 1 lit. a) DSGVO).</li>
        </ul>
      </section>
      <section class="mb-10">
        <h2 id="m104" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Blogs und Publikationsmedien</h2>
        <p class="mb-4 leading-relaxed">Wir nutzen Blogs oder vergleichbare Mittel der Onlinekommunikation und Publikation (nachfolgend "Publikationsmedium"). Die Daten der Leser werden für die Zwecke des Publikationsmediums nur insoweit verarbeitet, als es für dessen Darstellung und die Kommunikation zwischen Autoren und Lesern oder aus Gründen der Sicherheit erforderlich ist. Im Übrigen verweisen wir auf die Informationen zur Verarbeitung der Besucher unseres Publikationsmediums im Rahmen dieser Datenschutzhinweise.</p>

        <ul class="mb-4 space-y-2">
          <li class="mb-2"><strong class="font-medium">Verarbeitete Datenarten:</strong> Bestandsdaten (z. B. der vollständige Name, Wohnadresse, Kontaktinformationen, Kundennummer, etc.); Kontaktdaten (z. B. Post- und E-Mail-Adressen oder Telefonnummern); Inhaltsdaten (z. B. textliche oder bildliche Nachrichten und Beiträge sowie die sie betreffenden Informationen, wie z. B. Angaben zur Autorenschaft oder Zeitpunkt der Erstellung); Nutzungsdaten (z. B. Seitenaufrufe und Verweildauer, Klickpfade, Nutzungsintensität und -frequenz, verwendete Gerätetypen und Betriebssysteme, Interaktionen mit Inhalten und Funktionen). Meta-, Kommunikations- und Verfahrensdaten (z. B. IP-Adressen, Zeitangaben, Identifikationsnummern, beteiligte Personen).</li>
          <li class="mb-2"><strong class="font-medium">Betroffene Personen:</strong> Nutzer (z. B. Webseitenbesucher, Nutzer von Onlinediensten).</li>
          <li class="mb-2"><strong class="font-medium">Zwecke der Verarbeitung:</strong> Feedback (z. B. Sammeln von Feedback via Online-Formular); Bereitstellung unseres Onlineangebotes und Nutzerfreundlichkeit; Sicherheitsmaßnahmen. Organisations- und Verwaltungsverfahren.</li>
          <li class="mb-2"><strong class="font-medium">Aufbewahrung und Löschung:</strong> Löschung entsprechend Angaben im Abschnitt "Allgemeine Informationen zur Datenspeicherung und Löschung".</li>
          <li class="mb-2"><strong class="font-medium">Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
        </ul>

        <p class="mb-4 leading-relaxed"><strong class="font-medium">Weitere Hinweise zu Verarbeitungsprozessen, Verfahren und Diensten:</strong></p>

        <ul class="mb-4 space-y-3">
          <li>
            <strong class="font-medium">Kommentare und Beiträge: </strong>Wenn Nutzer Kommentare oder sonstige Beiträge hinterlassen, können ihre IP-Adressen auf Grundlage unserer berechtigten Interessen gespeichert werden. Das erfolgt zu unserer Sicherheit, falls jemand in Kommentaren und Beiträgen widerrechtliche Inhalte hinterlässt (Beleidigungen, verbotene politische Propaganda etc.). In diesem Fall können wir selbst für den Kommentar oder Beitrag belangt werden und sind daher an der Identität des Verfassers interessiert.
            <br><br>
            Des Weiteren behalten wir uns vor, auf Grundlage unserer berechtigten Interessen die Angaben der Nutzer zwecks Spamerkennung zu verarbeiten.
            <br><br>
            Auf derselben Rechtsgrundlage behalten wir uns vor, im Fall von Umfragen die IP-Adressen der Nutzer für deren Dauer zu speichern und Cookies zu verwenden, um Mehrfachabstimmungen zu vermeiden.
            <br><br>
            Die im Rahmen der Kommentare und Beiträge mitgeteilten Informationen zur Person, etwaige Kontakt- sowie Webseiteninformationen als auch die inhaltlichen Angaben werden von uns bis zum Widerspruch der Nutzer dauerhaft gespeichert; <strong class="font-medium">Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).
          </li>
        </ul>
      </section>

      <section class="mb-10">
        <h2 id="m182" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">Kontakt- und Anfrageverwaltung</h2>
        <p class="mb-4 leading-relaxed">Bei der Kontaktaufnahme mit uns (z. B. per Post, Kontaktformular, E-Mail, Telefon oder via soziale Medien) sowie im Rahmen bestehender Nutzer- und Geschäftsbeziehungen werden die Angaben der anfragenden Personen verarbeitet, soweit dies zur Beantwortung der Kontaktanfragen und etwaiger angefragter Maßnahmen erforderlich ist.</p>
        <ul class="mb-4 space-y-3">
          <li>
            <strong class="font-medium">Verarbeitete Datenarten:</strong><br>
            Bestandsdaten (z. B. der vollständige Name, Wohnadresse, Kontaktinformationen, Kundennummer, etc.); Kontaktdaten (z. B. Post- und E-Mail-Adressen oder Telefonnummern); Inhaltsdaten (z. B. textliche oder bildliche Nachrichten und Beiträge sowie die sie betreffenden Informationen, wie z. B. Angaben zur Autorenschaft oder Zeitpunkt der Erstellung); Nutzungsdaten (z. B. Seitenaufrufe und Verweildauer, Klickpfade, Nutzungsintensität und -frequenz, verwendete Gerätetypen und Betriebssysteme, Interaktionen mit Inhalten und Funktionen). Meta-, Kommunikations- und Verfahrensdaten (z. B. IP-Adressen, Zeitangaben, Identifikationsnummern, beteiligte Personen).</li>
          <li>
            <strong class="font-medium">Betroffene Personen:</strong><br>
            Kommunikationspartner.
          </li>
          <li>
            <strong class="font-medium">Zwecke der Verarbeitung:</strong><br>
            Kommunikation; Organisations- und Verwaltungsverfahren; Feedback (z. B. Sammeln von Feedback via Online-Formular). Bereitstellung unseres Onlineangebotes und Nutzerfreundlichkeit.
          </li>
          <li>
            <strong class="font-medium">Aufbewahrung und Löschung:</strong><br>
            Löschung entsprechend Angaben im Abschnitt "Allgemeine Informationen zur Datenspeicherung und Löschung".
          </li>
          <li>
            <strong class="font-medium">Rechtsgrundlagen:</strong><br>
            Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO). Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO).</li>
        </ul>
        <p class="mb-4 leading-relaxed">
          <strong class="font-medium">Weitere Hinweise zu Verarbeitungsprozessen, Verfahren und Diensten:</strong>
        </p>
        <ul class="mb-4 space-y-3">
          <li>
            <strong class="font-medium">Kontaktformular: </strong><br>
            Bei Kontaktaufnahme über unser Kontaktformular, per E-Mail oder anderen Kommunikationswegen, verarbeiten wir die uns übermittelten personenbezogenen Daten zur Beantwortung und Bearbeitung des jeweiligen Anliegens. Dies umfasst in der Regel Angaben wie Name, Kontaktinformationen und gegebenenfalls weitere Informationen, die uns mitgeteilt werden und zur angemessenen Bearbeitung erforderlich sind. Wir nutzen diese Daten ausschließlich für den angegebenen Zweck der Kontaktaufnahme und Kommunikation;<br>
            <span>
              <strong class="font-medium">Rechtsgrundlagen:</strong><br>
              Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO), Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).
            </span>
          </li>
        </ul>
      </section>
      <section class="mb-10">
        <h2 id="m263" class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface">
          Webanalyse, Monitoring und Optimierung
        </h2>
        <p class="mb-4 leading-relaxed">
          Die Webanalyse (auch als „Reichweitenmessung" bezeichnet) dient der Auswertung der Besucherströme unseres Onlineangebots und kann Verhalten, Interessen oder demografische Informationen zu den Besuchern, wie beispielsweise Alter oder Geschlecht, als pseudonyme Werte umfassen. Mithilfe der Reichweitenanalyse können wir zum Beispiel erkennen, zu welcher Zeit unser Onlineangebot oder dessen Funktionen beziehungsweise Inhalte am häufigsten genutzt werden, oder zur Wiederverwendung einladen. Ebenso ist es uns möglich, nachzuvollziehen, welche Bereiche der Optimierung bedürfen.
        </p>
        <p class="mb-4 leading-relaxed">
          Neben der Webanalyse können wir auch Testverfahren einsetzen, um etwa unterschiedliche Versionen unseres Onlineangebots oder seiner Bestandteile zu testen und zu optimieren.
        </p>
      </section>
      <div class="space-y-4 mb-4">
        <p>
          Neben der Webanalyse können wir auch Testverfahren einsetzen, um etwa unterschiedliche Versionen unseres Onlineangebots oder seiner Bestandteile zu testen und zu optimieren.
        </p>
        <p>
          Sofern nachfolgend nicht anders angegeben, können zu diesen Zwecken Profile, also zu einem Nutzungsvorgang zusammengefasste Daten, angelegt und Informationen in einem Browser bzw. in einem Endgerät gespeichert und dann ausgelesen werden. Zu den erhobenen Angaben gehören insbesondere besuchte Websites und dort genutzte Elemente sowie technische Auskünfte, wie etwa der verwendete Browser, das benutzte Computersystem sowie Angaben zu Nutzungszeiten. Sofern sich Nutzer in die Erhebung ihrer Standortdaten uns gegenüber oder gegenüber den Anbietern der von uns eingesetzten Dienste einverstanden erklärt haben, ist auch die Verarbeitung von Standortdaten möglich.
        </p>
        <p>
          Darüber hinaus werden die IP-Adressen der Nutzer gespeichert. Jedoch nutzen wir ein IP-Masking-Verfahren <span class="italic">(d. h. Pseudonymisierung durch Kürzung der IP-Adresse)</span> zum Schutz der Nutzer. Generell werden die im Rahmen von Webanalyse, A/B-Testings und Optimierung keine Klardaten der Nutzer <span class="italic">(wie z. B. E-Mail-Adressen oder Namen)</span> gespeichert, sondern Pseudonyme. Das heißt, wir als auch die Anbieter der eingesetzten Software kennen nicht die tatsächliche Identität der Nutzer, sondern nur die zum Zweck der jeweiligen Verfahren in deren Profilen gespeicherten Angaben.
        </p>
        <p>
          <span class="font-semibold">Hinweise zu Rechtsgrundlagen:</span> Sofern wir die Nutzer um deren Einwilligung in den Einsatz der Drittanbieter bitten, stellt die Rechtsgrundlage der Datenverarbeitung die Einwilligung dar. Ansonsten werden die Nutzerdaten auf Grundlage unserer berechtigten Interessen <span class="italic">(d. h. Interesse an effizienten, wirtschaftlichen und empfängerfreundlichen Leistungen)</span> verarbeitet. In diesem Zusammenhang möchten wir Sie auch auf die Informationen zur Verwendung von Cookies in dieser Datenschutzerklärung hinweisen.
        </p>
        <ul class="list-disc pl-5 space-y-1 text-sm">
          <li><span class="font-semibold">Verarbeitete Datenarten:</span> Nutzungsdaten <span class="italic">(z. B. Seitenaufrufe und Verweildauer, Klickpfade, Nutzungsintensität und -frequenz, verwendete Gerätetypen und Betriebssysteme, Interaktionen mit Inhalten und Funktionen)</span>. Meta-, Kommunikations- und Verfahrensdaten <span class="italic">(z. B. IP-Adressen, Zeitangaben, Identifikationsnummern, beteiligte Personen)</span>.</li>
          <li><span class="font-semibold">Betroffene Personen:</span> Nutzer <span class="italic">(z. B. Webseitenbesucher, Nutzer von Onlinediensten)</span>.</li>
          <li><span class="font-semibold">Zwecke der Verarbeitung:</span> Reichweitenmessung <span class="italic">(z. B. Zugriffsstatistiken, Erkennung wiederkehrender Besucher)</span>. Profile mit nutzerbezogenen Informationen <span class="italic">(Erstellen von Nutzerprofilen)</span>.</li>
          <li><span class="font-semibold">Aufbewahrung und Löschung:</span> Löschung entsprechend Angaben im Abschnitt <span class="italic">"Allgemeine Informationen zur Datenspeicherung und Löschung"</span>. Speicherung von Cookies von bis zu 2 Jahren <span class="italic">(Sofern nicht anders angegeben, können Cookies und ähnliche Speichermethoden für einen Zeitraum von zwei Jahren auf den Geräten der Nutzer gespeichert werden.)</span>.</li>
          <li><span class="font-semibold">Sicherheitsmaßnahmen:</span> IP-Masking <span class="italic">(Pseudonymisierung der IP-Adresse)</span>.</li>
          <li><span class="font-semibold">Rechtsgrundlagen:</span> Einwilligung <span class="italic">(Art. 6 Abs. 1 S. 1 lit. a) DSGVO)</span>. Berechtigte Interessen <span class="italic">(Art. 6 Abs. 1 S. 1 lit. f) DSGVO)</span>.</li>
        </ul>
      </div>
      <section class="mb-10">
        <h2
          id="mHoneypot"
          class="mb-4 border-b border-outline-variant pb-2 text-headline-small text-on-surface"
        >
          Honeypot und Bedrohungslage
        </h2>
        <p class="mb-4 leading-relaxed">
          Auf unseren Minecraft-Serveradressen läuft ein Honeypot. Er beobachtet eingehende
          Verbindungen, führt dafür aber kein Spiel aus. Was er aufzeichnet, zeigen wir öffentlich
          auf der Seite
          <a
            :href="threatLandscapePage"
            class="text-primary underline underline-offset-2 hover:decoration-2"
          >Bedrohungslage</a>.
        </p>
        <ul class="mb-4 space-y-3">
          <li>
            <strong class="font-medium">Zweck der Verarbeitung:</strong><br>
            IT-Sicherheitsforschung sowie Schutz des Netzwerks und seiner Spielerinnen und Spieler
            vor automatisierten Angriffen.
          </li>
          <li>
            <strong class="font-medium">Rechtsgrundlage:</strong><br>
            Berechtigte Interessen (Art. 6 Abs. 1 lit. f DSGVO). Die Abwägung: Nur die Erfassung
            zeigt, was eine öffentliche Serveradresse tatsächlich erreicht. Es werden nur die Daten
            verarbeitet, die die Auswertung braucht. Eine aufgeführte Adresse ist die Quelle eines
            Scans und kein Urteil über die Person oder Organisation dahinter. Passwörter werden
            nicht gespeichert, und eine Adresse wird auf Wunsch entfernt.
          </li>
          <li>
            <strong class="font-medium">Verarbeitete Datenarten:</strong><br>
            Quell-IP-Adresse; AS-Organisation und Land; Verbindungs- und Sitzungszeiten; Befehle;
            Textauszüge von höchstens 256 Zeichen; Benutzernamen und Client-Marke, wie der Client
            sie gesendet hat; die Serveradresse, die der Client eingegeben hat. Passwörter werden
            nicht gespeichert. Bei Anmeldebefehlen wird nur der Befehlsname festgehalten.
          </li>
          <li>
            <strong class="font-medium">Veröffentlichung:</strong><br>
            Die Seite Bedrohungslage veröffentlicht die Quelladressen der erfassten Bots, damit
            nachvollziehbar ist, was die Server erreicht.
          </li>
          <li>
            <strong class="font-medium">Aufbewahrung und Löschung:</strong><br>
            Ereignisse und Sitzungen werden 365 Tage gespeichert und danach automatisch gelöscht.
            Bot-Datensätze bleiben erhalten, solange ihnen Sitzungen zugeordnet sind.
          </li>
          <li>
            <strong class="font-medium">Widerspruch:</strong><br>
            Du kannst aus Gründen, die sich aus deiner besonderen Situation ergeben, jederzeit gegen
            diese Verarbeitung Widerspruch einlegen (Art. 21 DSGVO).
          </li>
          <li>
            <strong class="font-medium">Entfernung:</strong><br>
            Wenn deine Adresse hier erscheint und du ihre Entfernung wünschst, schreibe an <a
            href="mailto:contact@onelitefeather.net" class="text-primary underline
            underline-offset-2 hover:decoration-2">contact@onelitefeather.net</a>. Die Entfernung
            löscht die Daten dieser Adresse und schließt sie von künftiger Erfassung aus.
          </li>
          <li>
            <strong class="font-medium">Land- und AS-Daten:</strong><br>
            DB-IP Lite, lizenziert unter CC BY 4.0. Quelle:
            <a
              href="https://db-ip.com/"
              target="_blank"
              rel="noopener noreferrer"
              class="text-primary underline underline-offset-2 hover:decoration-2"
            >db-ip.com</a>.
          </li>
        </ul>
      </section>
      <p class="mt-10 border-t border-outline-variant pt-4 text-body-medium text-on-surface-variant">
        <a
href="https://datenschutz-generator.de/" title="Rechtstext von Dr. Schwenke - für weitere Informationen bitte anklicken."
           target="_blank" rel="noopener noreferrer nofollow"
           class="text-primary underline underline-offset-2 hover:decoration-2">
          Erstellt mit kostenlosem Datenschutz-Generator.de von Dr. Thomas Schwenke
        </a>
      </p>
    </div>
  </div>
</template>

<style scoped>

</style>