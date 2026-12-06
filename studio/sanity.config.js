import { defineConfig, defineField, defineType } from 'sanity';
import { structureTool } from 'sanity/structure';

const projectId = process.env.SANITY_STUDIO_PROJECT_ID;
const dataset = process.env.SANITY_STUDIO_DATASET || 'production';
const pageNames = {
  index: 'Home', about: 'About', education: 'Education', experience: 'Work experience',
  award: 'Awards', publications: 'Publications', scholars: 'Scholars', uil: 'Urban Informatics Lab'
};
const pageIds = Object.keys(pageNames).map(slug => 'page-' + slug);
const preview = { select: { title: 'label' } };
const hiddenUnless = kind => ({ parent }) => parent?.kind !== kind;
const fixedArray = { disableActions: ['add', 'remove', 'duplicate', 'copy'] };

const types = [
  defineType({
    name: 'scholarPhoto', title: 'Shared scholar photo', type: 'document',
    fields: [
      defineField({ name: 'title', title: 'Scholar name', type: 'string', readOnly: true }),
      defineField({ name: 'original', title: 'Original image', type: 'string', readOnly: true }),
      defineField({ name: 'photo', title: 'Replace photo on both pages', type: 'image' }),
      defineField({ name: 'alt', title: 'Image description', type: 'string' })
    ]
  }),
  defineType({
    name: 'pageField', title: 'Content field', type: 'object', preview,
    fields: [
      defineField({ name: 'label', type: 'string', readOnly: true }),
      defineField({ name: 'kind', type: 'string', hidden: true, readOnly: true }),
      defineField({ name: 'value', title: 'Text, link or existing image path', type: 'text', rows: 3, readOnly: ({ parent }) => Boolean(parent?.sharedPhoto) }),
      defineField({ name: 'photo', title: 'Replace image', type: 'image', hidden: context => hiddenUnless('image')(context) || Boolean(context.parent?.sharedPhoto) }),
      defineField({ name: 'alt', title: 'Image description', type: 'string', hidden: context => hiddenUnless('image')(context) || Boolean(context.parent?.sharedPhoto) }),
      defineField({ name: 'sharedPhoto', title: 'Edit this image under Shared scholar photos', type: 'reference', to: [{ type: 'scholarPhoto' }], readOnly: true, hidden: ({ parent }) => !parent?.sharedPhoto })
    ]
  }),
  defineType({
    name: 'pageSection', title: 'Page section', type: 'object', preview,
    fields: [
      defineField({ name: 'label', type: 'string', readOnly: true }),
      defineField({ name: 'fields', title: 'Existing content', type: 'array', of: [{ type: 'pageField' }], options: fixedArray })
    ]
  }),
  defineType({
    name: 'portfolioEntry', title: 'New entry', type: 'object',
    fields: [
      defineField({ name: 'title', type: 'string', validation: rule => rule.required() }),
      defineField({ name: 'subtitle', title: 'Year, journal or role', type: 'string' }),
      defineField({ name: 'description', type: 'text' }),
      defineField({ name: 'image', type: 'image' }),
      defineField({ name: 'imageAlt', title: 'Image description', type: 'string' }),
      defineField({ name: 'link', title: 'External link', type: 'url' }),
      defineField({ name: 'attachment', title: 'PDF attachment', type: 'file', options: { accept: 'application/pdf' } })
    ]
  }),
  defineType({
    name: 'portfolioPage', title: 'Portfolio page', type: 'document',
    fields: [
      defineField({ name: 'title', title: 'Page name', type: 'string', readOnly: true }),
      defineField({ name: 'browserTitle', title: 'Browser tab title', type: 'string' }),
      defineField({ name: 'sections', type: 'array', of: [{ type: 'pageSection' }], options: fixedArray }),
      defineField({
        name: 'entries', title: 'Additional entries',
        description: 'Add entries here. They appear in a list at the bottom of this page.',
        type: 'array', of: [{ type: 'portfolioEntry' }]
      })
    ]
  })
];

export default defineConfig({
  name: 'portfolio', title: 'Academic Portfolio', projectId, dataset,
  schema: { types, templates: previous => previous.filter(template => !['portfolioPage', 'scholarPhoto'].includes(template.schemaType)) },
  document: {
    actions: (actions, context) => (pageIds.includes(context.documentId) || context.schemaType === 'scholarPhoto')
      ? actions.filter(action => !['delete', 'duplicate', 'unpublish'].includes(action.action))
      : actions
  },
  plugins: [structureTool({
    structure: S => S.list().title('Portfolio pages').items(
      [...Object.entries(pageNames).map(([slug, title]) => S.listItem().id(slug).title(title)
        .child(S.document().schemaType('portfolioPage').documentId('page-' + slug).title(title))),
      S.listItem().id('scholarPhotos').title('Shared scholar photos')
        .child(S.documentTypeList('scholarPhoto').title('Shared scholar photos'))]
    )
  })]
});
