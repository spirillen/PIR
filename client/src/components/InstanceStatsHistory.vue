<template>
  <div class="row">
    <div class="chart col-md-6" v-for="chart in charts" :key="chart.id">
      <la-cartesian autoresize :bound="[0]" :data="chart.data">
        <defs>
          <linearGradient id="orange-fill" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="#f2690d" offset="0%" stop-opacity="0.4"></stop>
            <stop stop-color="#f2690d" offset="20%" stop-opacity="0.2"></stop>
            <stop stop-color="#f2690d" offset="100%" stop-opacity="0"></stop>
          </linearGradient>
          <linearGradient id="green-fill" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="#83d7db" offset="0%" stop-opacity="0.4"></stop>
            <stop stop-color="#83d7db" offset="20%" stop-opacity="0.2"></stop>
            <stop stop-color="#83d7db" offset="100%" stop-opacity="0"></stop>
          </linearGradient>
          <linearGradient id="blue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="#6bc3e7" offset="0%" stop-opacity="0.4"></stop>
            <stop stop-color="#6bc3e7" offset="20%" stop-opacity="0.2"></stop>
            <stop stop-color="#6bc3e7" offset="100%" stop-opacity="0"></stop>
          </linearGradient>
        </defs>

        <la-area color="#f2690d" fill-color="url(#orange-fill)" animated curve prop="value1" :label="chart.label1"></la-area>
        <la-area v-if="chart.label2" color="#83d7db" fill-color="url(#green-fill)" animated curve prop="value2" :label="chart.label2"></la-area>
        <la-area v-if="chart.label3" color="#6bc3e7" fill-color="url(#blue-fill)" animated curve prop="value3" :label="chart.label3"></la-area>

        <la-x-axis v-bind:fontSize="11" prop="date" :interval="interval"></la-x-axis>
        <la-y-axis v-bind:fontSize="11" :format="formatNumber" :interval="interval"></la-y-axis>
        <la-tooltip></la-tooltip>
        <la-legend v-if="chart.label2" selectable ></la-legend>
        <la-legend v-else></la-legend>
      </la-cartesian>
    </div>
  </div>
</template>

<style lang="scss">

  .chart {
    margin-top: 50px;

    svg g line {
      display: none;
    }
  }

</style>

<script lang="ts">
  import { Component, Vue } from 'vue-property-decorator'
  import { getGlobalStatsHistory } from '../shared/instance-http'

  import { Area, Cartesian, Legend, Tooltip, XAxis, YAxis } from 'laue'
  import { GlobalStats } from '../../../shared/models/global-stats.model'

  @Component({
    components: {
      LaCartesian: Cartesian,
      LaArea: Area,
      LaXAxis: XAxis,
      LaYAxis: YAxis,
      LaTooltip: Tooltip,
      LaLegend: Legend
    }
  })
  export default class InstanceStatsHistory extends Vue {
    charts: any[] = []
    total!: number

    async mounted () {
      const beforeDate = this.$route?.query?.beforeDate as string
      const history = await getGlobalStatsHistory({ beforeDate })
      const data = history.data.reverse()

      this.charts = [
        this.chartBuilder([ 'Instances' ], data, [ 'totalInstances' ]),
        this.chartBuilder([ 'Videos' ], data, [ 'totalVideos' ]),

        this.chartBuilder([ 'Users', 'Active users' ], data, [ 'totalUsers', 'totalMonthlyActiveUsers' ]),
        this.chartBuilder([ 'Comments' ], data, [ 'totalVideoComments' ]),

        this.chartBuilder([ 'Files Size' ], data, [ 'totalVideoFilesSize' ]),
        this.chartBuilder([ 'Views' ], data, [ 'totalVideoViews' ])
      ]

      this.total = data.length
    }

    formatNumber (value: number) {
      const dictionary = [
        { max: 1000, type: '' },
        { max: 1000000, type: 'K' },
        { max: 1000000000, type: 'M' },
        { max: 1000000000000, type: 'G' },
        { max: 1000000000000000, type: 'T' },
      ]

      const format = dictionary.find(d => value < d.max) || dictionary[dictionary.length - 1]
      const calc = Math.floor(value / (format.max / 1000))

      return `${calc}${format.type}`
    }

    interval (i: number) {
      const points = Math.ceil(this.total/4)

      return i === 0 || i === this.total - 1 || i % points === 0
    }

    private chartBuilder (labels: string[], data: { date: string, stats: GlobalStats }[], keys: (keyof GlobalStats)[]) {
      const result: any = {}
      let i = 1

      for (const label of labels) {
        Object.assign(result, {
          ['label' + i]: label,
        })

        i++
      }

      return Object.assign(result, {
        data: data.map(d => {
          const base = {
            date: new Date(d.date).toLocaleDateString()
          }

          let i = 1

          for (const key of keys) {
            Object.assign(base, {
              ['value' + i]: d.stats[key]
            })

            i++
          }

          return base
        })
      })
    }
  }
</script>
