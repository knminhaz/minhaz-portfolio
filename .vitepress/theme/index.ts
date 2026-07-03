import type { Theme } from 'vitepress'
import Layout          from './Layout.vue'
import PublicationList from './components/PublicationList.vue'
import CitationMetrics from './components/CitationMetrics.vue'
import MathBlock       from './components/MathBlock.vue'
import 'katex/dist/katex.min.css'
import './custom.css'

export default {
  Layout,
  enhanceApp({ app }) {
    app.component('PublicationList', PublicationList)
    app.component('CitationMetrics', CitationMetrics)
    app.component('MathBlock',       MathBlock)
  },
} satisfies Theme
