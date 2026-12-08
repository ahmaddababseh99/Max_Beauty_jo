import type { Schema, Struct } from '@strapi/strapi';

export interface HomeArticles extends Struct.ComponentSchema {
  collectionName: 'components_home_articless';
  info: {
    displayName: 'Articles';
    icon: 'book';
  };
  attributes: {
    articles: Schema.Attribute.Relation<'oneToMany', 'api::article.article'>;
    limit: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<3>;
    link: Schema.Attribute.Component<'shared.link', false>;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface HomeBrandsStrip extends Struct.ComponentSchema {
  collectionName: 'components_home_brands_strips';
  info: {
    description: '\u0627\u0644\u0645\u0627\u0631\u0643\u0627\u062A \u0628\u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629: \u0627\u062E\u062A\u0627\u0631 \u0644\u062D\u062F 20 \u0645\u0627\u0631\u0643\u0629 \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628 (\u0627\u0644\u0623\u0648\u0644\u0649 \u0628\u062A\u0637\u0644\u0639 \u0643\u0628\u064A\u0631\u0629)\u060C \u0648\u0623\u0632\u0631\u0627\u0631 \u0627\u0644\u0623\u0642\u0633\u0627\u0645 \u0628\u062A\u0646\u0639\u0645\u0644 \u0644\u062D\u0627\u0644\u0647\u0627 \u0645\u0646 \u0623\u0642\u0633\u0627\u0645 \u0645\u0646\u062A\u062C\u0627\u062A\u0647\u0627';
    displayName: 'Brands strip';
    icon: 'briefcase';
  };
  attributes: {
    brands: Schema.Attribute.Relation<'oneToMany', 'api::brand.brand'>;
    link: Schema.Attribute.Component<'shared.link', false>;
    show_tabs: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface HomeBundles extends Struct.ComponentSchema {
  collectionName: 'components_home_bundless';
  info: {
    displayName: 'Bundles';
    icon: 'layer';
  };
  attributes: {
    bundles: Schema.Attribute.Relation<
      'oneToMany',
      'api::routine-bundle.routine-bundle'
    >;
    limit: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<3>;
    link: Schema.Attribute.Component<'shared.link', false>;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface HomeConcernGrid extends Struct.ComponentSchema {
  collectionName: 'components_home_concern_grids';
  info: {
    displayName: 'Concern grid';
    icon: 'apps';
  };
  attributes: {
    concerns: Schema.Attribute.Relation<'oneToMany', 'api::concern.concern'>;
    link: Schema.Attribute.Component<'shared.link', false>;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface HomeFeatures extends Struct.ComponentSchema {
  collectionName: 'components_home_featuress';
  info: {
    displayName: 'Features band';
    icon: 'star';
  };
  attributes: {
    items: Schema.Attribute.Component<'shared.icon-item', true>;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface HomeHero extends Struct.ComponentSchema {
  collectionName: 'components_home_heros';
  info: {
    displayName: 'Hero';
    icon: 'picture';
  };
  attributes: {
    badge_text: Schema.Attribute.String;
    badge_title: Schema.Attribute.String;
    hero_products: Schema.Attribute.Relation<
      'oneToMany',
      'api::product.product'
    >;
    image: Schema.Attribute.Media<'images'>;
    primary_cta: Schema.Attribute.Component<'shared.link', false>;
    secondary_cta: Schema.Attribute.Component<'shared.link', false>;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    trust_points: Schema.Attribute.Component<'shared.icon-item', true>;
  };
}

export interface HomeNewsletter extends Struct.ComponentSchema {
  collectionName: 'components_home_newsletters';
  info: {
    displayName: 'Newsletter';
    icon: 'envelop';
  };
  attributes: {
    button: Schema.Attribute.String;
    placeholder: Schema.Attribute.String;
    success_text: Schema.Attribute.Text;
    success_title: Schema.Attribute.String;
    text: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface HomeProductRail extends Struct.ComponentSchema {
  collectionName: 'components_home_product_rails';
  info: {
    displayName: 'Product rail';
    icon: 'grid';
  };
  attributes: {
    limit: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<8>;
    link: Schema.Attribute.Component<'shared.link', false>;
    products: Schema.Attribute.Relation<'oneToMany', 'api::product.product'>;
    source: Schema.Attribute.Enumeration<
      ['best_sellers', 'top_rated', 'on_sale', 'new_arrivals', 'manual']
    > &
      Schema.Attribute.DefaultTo<'best_sellers'>;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface NavMenuColumn extends Struct.ComponentSchema {
  collectionName: 'components_nav_menu_columns';
  info: {
    displayName: 'Menu column';
    icon: 'apps';
  };
  attributes: {
    links: Schema.Attribute.Component<'shared.link', true>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface NavMenuItem extends Struct.ComponentSchema {
  collectionName: 'components_nav_menu_items';
  info: {
    displayName: 'Menu item';
    icon: 'link';
  };
  attributes: {
    highlight: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    kind: Schema.Attribute.Enumeration<
      ['link', 'skin_mega', 'categories_mega', 'brands_mega']
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'link'>;
    label: Schema.Attribute.String & Schema.Attribute.Required;
    url: Schema.Attribute.String;
    visible: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
  };
}

export interface OrderItem extends Struct.ComponentSchema {
  collectionName: 'components_order_items';
  info: {
    displayName: 'Order item';
    icon: 'shoppingCart';
  };
  attributes: {
    line_total: Schema.Attribute.Decimal;
    product: Schema.Attribute.Relation<'oneToOne', 'api::product.product'>;
    product_name: Schema.Attribute.String;
    quantity: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<1>;
    subscription_months: Schema.Attribute.Integer &
      Schema.Attribute.DefaultTo<0>;
    unit_price: Schema.Attribute.Decimal;
  };
}

export interface PageRichText extends Struct.ComponentSchema {
  collectionName: 'components_page_rich_texts';
  info: {
    description: '\u0639\u0646\u0648\u0627\u0646 \u0648\u0646\u0635 \u0645\u0646\u0633\u0651\u0642 (\u0641\u0642\u0631\u0627\u062A\u060C \u0639\u0646\u0627\u0648\u064A\u0646\u060C \u0642\u0648\u0627\u0626\u0645\u060C \u0631\u0648\u0627\u0628\u0637)';
    displayName: 'Text';
    icon: 'align-right';
  };
  attributes: {
    body: Schema.Attribute.Blocks;
    title: Schema.Attribute.String;
  };
}

export interface QuizOption extends Struct.ComponentSchema {
  collectionName: 'components_quiz_options';
  info: {
    displayName: 'Quiz option';
    icon: 'check';
  };
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required;
    subtitle: Schema.Attribute.String;
    value: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface QuizQuestion extends Struct.ComponentSchema {
  collectionName: 'components_quiz_questions';
  info: {
    displayName: 'Quiz question';
    icon: 'question';
  };
  attributes: {
    hint: Schema.Attribute.Text;
    key: Schema.Attribute.Enumeration<
      ['skin', 'concern', 'sensitivity', 'pregnancy', 'steps', 'budget']
    > &
      Schema.Attribute.Required;
    options: Schema.Attribute.Component<'quiz.option', true>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedAnnouncement extends Struct.ComponentSchema {
  collectionName: 'components_shared_announcements';
  info: {
    displayName: 'Announcement';
    icon: 'bullhorn';
  };
  attributes: {
    icon: Schema.Attribute.Enumeration<
      [
        'truck',
        'shield',
        'cal',
        'chat',
        'baby',
        'alert',
        'refresh',
        'gift',
        'clock',
        'spark',
        'tag',
        'drop',
        'heart',
        'check',
      ]
    >;
    text: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedIconItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_icon_items';
  info: {
    displayName: 'Icon item';
    icon: 'star';
  };
  attributes: {
    icon: Schema.Attribute.Enumeration<
      [
        'truck',
        'shield',
        'cal',
        'chat',
        'baby',
        'alert',
        'refresh',
        'gift',
        'clock',
        'spark',
        'tag',
        'drop',
        'heart',
        'check',
      ]
    > &
      Schema.Attribute.DefaultTo<'check'>;
    text: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedLink extends Struct.ComponentSchema {
  collectionName: 'components_shared_links';
  info: {
    displayName: 'Link';
    icon: 'link';
  };
  attributes: {
    highlight: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    label: Schema.Attribute.String & Schema.Attribute.Required;
    url: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: 'components_shared_seos';
  info: {
    displayName: 'SEO';
    icon: 'search';
  };
  attributes: {
    canonical_url: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 255;
      }>;
    meta_description: Schema.Attribute.Text;
    meta_title: Schema.Attribute.String;
    share_image: Schema.Attribute.Media<'images'>;
  };
}

export interface SharedTextItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_text_items';
  info: {
    displayName: 'Text item';
    icon: 'bulletList';
  };
  attributes: {
    text: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'home.articles': HomeArticles;
      'home.brands-strip': HomeBrandsStrip;
      'home.bundles': HomeBundles;
      'home.concern-grid': HomeConcernGrid;
      'home.features': HomeFeatures;
      'home.hero': HomeHero;
      'home.newsletter': HomeNewsletter;
      'home.product-rail': HomeProductRail;
      'nav.menu-column': NavMenuColumn;
      'nav.menu-item': NavMenuItem;
      'order.item': OrderItem;
      'page.rich-text': PageRichText;
      'quiz.option': QuizOption;
      'quiz.question': QuizQuestion;
      'shared.announcement': SharedAnnouncement;
      'shared.icon-item': SharedIconItem;
      'shared.link': SharedLink;
      'shared.seo': SharedSeo;
      'shared.text-item': SharedTextItem;
    }
  }
}
