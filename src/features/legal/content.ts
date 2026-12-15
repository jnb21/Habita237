/**
 * PLACEHOLDER legal texts. They describe how the app actually handles data, but they are
 * not legal advice: have them reviewed (Cameroon's 2024 personal data protection law,
 * App Store and Google Play rules) before launch, and fill in the company details.
 */
export type LegalDoc = 'privacy' | 'terms';
type Section = { heading: string; body: string };
type LegalText = { title: string; updated: string; sections: Section[] };

const COMPANY = '[Company name, address, RCCM]';
const CONTACT = '[contact email]';

export const LEGAL: Record<'fr' | 'en', Record<LegalDoc, LegalText>> = {
  fr: {
    privacy: {
      title: 'Politique de confidentialité',
      updated: 'Brouillon — à faire relire avant le lancement',
      sections: [
        {
          heading: 'Qui sommes-nous',
          body: `Habita237 est édité par ${COMPANY}. Pour toute question sur vos données : ${CONTACT}.`,
        },
        {
          heading: 'Les données que nous collectons',
          body: "Votre numéro de téléphone (connexion par SMS), votre nom, votre type de compte, votre numéro WhatsApp si vous le donnez, vos annonces et leurs photos, vos favoris, vos messages, vos signalements, et les documents envoyés pour obtenir le badge Vérifié ou réclamer un hôtel. Votre position n'est utilisée que sur votre téléphone pour trier les logements par distance ; elle n'est pas enregistrée sur nos serveurs, sauf l'emplacement que vous placez sur une annonce.",
        },
        {
          heading: 'Pourquoi',
          body: 'Pour faire fonctionner le service : vous connecter, afficher les annonces, mettre en relation chercheurs et propriétaires, envoyer des notifications de messages, lutter contre les arnaques et vérifier les annonceurs.',
        },
        {
          heading: 'Qui peut voir quoi',
          body: "Les annonces publiées sont publiques. Votre numéro n'est montré qu'aux personnes connectées qui consultent votre annonce. Vos messages ne sont visibles que par les deux participants. Vos documents de vérification sont privés : seuls vous et l'équipe Habita237 y avez accès.",
        },
        {
          heading: 'Hébergement et sous-traitants',
          body: "Les données sont hébergées chez Supabase (base de données, fichiers). Les SMS de connexion passent par un fournisseur d'envoi de SMS, et les notifications par le service de notifications d'Expo. [Préciser les pays d'hébergement et les garanties de transfert.]",
        },
        {
          heading: 'Durée de conservation',
          body: 'Vos données sont conservées tant que votre compte existe. Les documents de vérification sont supprimés [délai à préciser] après la décision.',
        },
        {
          heading: 'Vos droits',
          body: 'Conformément à la loi camerounaise de 2024 sur la protection des données à caractère personnel, vous pouvez accéder à vos données, les corriger et les supprimer. Vous pouvez supprimer votre compte à tout moment dans Compte → Supprimer mon compte : vos annonces, photos, favoris et messages sont alors effacés.',
        },
      ],
    },
    terms: {
      title: "Conditions d'utilisation",
      updated: 'Brouillon — à faire relire avant le lancement',
      sections: [
        {
          heading: 'Le service',
          body: "Habita237 met en relation des personnes qui cherchent un logement avec des propriétaires, agences, gestionnaires autorisés et hôtels. Habita237 n'est pas partie aux contrats de location et n'encaisse aucun paiement.",
        },
        {
          heading: 'Vos engagements',
          body: 'Publier uniquement des logements que vous avez le droit de louer, avec des informations et photos exactes ; ne pas publier de contenu trompeur, offensant ou illégal ; respecter les autres utilisateurs.',
        },
        {
          heading: 'Sécurité',
          body: "Ne payez jamais d'avance sans avoir visité le logement et vérifié l'identité du bailleur. Signalez toute annonce suspecte avec le bouton Signaler.",
        },
        {
          heading: 'Badge Vérifié',
          body: "Le badge indique que l'équipe a contrôlé des documents d'identité ou d'entreprise. Il ne garantit pas chaque annonce.",
        },
        {
          heading: 'Hôtels référencés',
          body: "Certains hôtels sont ajoutés par l'équipe à partir de leurs informations publiques. Un hôtel peut réclamer sa page pour la gérer, ou demander son retrait.",
        },
        {
          heading: 'Modération',
          body: 'Nous pouvons retirer une annonce ou suspendre un compte qui ne respecte pas ces conditions.',
        },
        { heading: 'Contact', body: `${COMPANY} — ${CONTACT}` },
      ],
    },
  },
  en: {
    privacy: {
      title: 'Privacy policy',
      updated: 'Draft — have it reviewed before launch',
      sections: [
        {
          heading: 'Who we are',
          body: `Habita237 is published by ${COMPANY}. Questions about your data: ${CONTACT}.`,
        },
        {
          heading: 'Data we collect',
          body: 'Your phone number (SMS sign-in), your name, account type, WhatsApp number if you give it, your listings and their photos, favourites, messages, reports, and the documents you send to get the Verified badge or claim a hotel. Your location is only used on your phone to sort homes by distance; it is not stored on our servers, except the pin you place on a listing.',
        },
        {
          heading: 'Why',
          body: 'To run the service: sign you in, show listings, connect seekers and owners, send message notifications, fight scams and verify publishers.',
        },
        {
          heading: 'Who can see what',
          body: 'Published listings are public. Your number is only shown to signed-in people viewing your listing. Messages are visible only to the two participants. Verification documents are private: only you and the Habita237 team can access them.',
        },
        {
          heading: 'Hosting and processors',
          body: "Data is hosted by Supabase (database, files). Sign-in texts go through an SMS provider and notifications through Expo's push service. [State hosting countries and transfer safeguards.]",
        },
        {
          heading: 'Retention',
          body: 'We keep your data while your account exists. Verification documents are deleted [period to define] after the decision.',
        },
        {
          heading: 'Your rights',
          body: "Under Cameroon's 2024 personal data protection law you can access, correct and delete your data. You can delete your account at any time in Account → Delete my account: your listings, photos, favourites and messages are then erased.",
        },
      ],
    },
    terms: {
      title: 'Terms of use',
      updated: 'Draft — have it reviewed before launch',
      sections: [
        {
          heading: 'The service',
          body: 'Habita237 connects people looking for a home with owners, agencies, authorised property managers and hotels. Habita237 is not a party to rental agreements and takes no payments.',
        },
        {
          heading: 'Your commitments',
          body: 'Only list homes you are allowed to rent, with accurate information and photos; do not post misleading, offensive or illegal content; respect other users.',
        },
        {
          heading: 'Safety',
          body: "Never pay in advance before visiting the home and checking the landlord's identity. Report any suspicious listing with the Report button.",
        },
        {
          heading: 'Verified badge',
          body: 'The badge means our team checked identity or business documents. It does not guarantee every listing.',
        },
        {
          heading: 'Listed hotels',
          body: 'Some hotels are added by our team from their public information. A hotel can claim its page to manage it, or ask for it to be removed.',
        },
        {
          heading: 'Moderation',
          body: 'We may remove a listing or suspend an account that breaks these terms.',
        },
        { heading: 'Contact', body: `${COMPANY} — ${CONTACT}` },
      ],
    },
  },
};
