<template>
  <div>
    <div v-if="stats">
      <h1 v-if="beforeDate">Statistics for {{ beforeDateDisplay }}</h1>

      <div class="dashboard">
        <div class="block">
          <span class="value">{{ stats.totalInstances | formatNumber }}</span>
          <span class="label">Instances</span>
        </div>

        <div class="block">
          <span class="value">{{ stats.totalUsers | formatNumber }}</span>
          <span class="label">Users</span>
        </div>

        <div class="block">
          <span class="value">{{ stats.totalVideoComments | formatNumber }}</span>
          <span class="label">Comments</span>
        </div>

        <div class="block">
          <span class="value">{{ stats.totalVideos | formatNumber }}</span>
          <span class="label">Videos</span>
        </div>

        <div class="block">
          <span class="value">{{ stats.totalVideoViews | formatNumber }}</span>
          <span class="label">Views</span>
        </div>

        <div class="block">
          <span class="value">{{ stats.totalVideoFilesSize | formatBytes }}</span>
          <span class="label">Of video files</span>
        </div>
      </div>
    </div>
    <div v-else class="empty-state">
      <p>Sorry, we don't have any data for {{ beforeDateDisplay }}</p>
    </div>

    <instance-stats-history v-if="stats" class="instance-stats-history"></instance-stats-history>
  </div>
</template>

<style lang="scss">

  h1,
  p {
    color: rgba(0, 0, 0, 0.5);
    font-size: 18px;
    font-weight: 400;
    margin-bottom: 20px;
  }

  .dashboard {
    display: grid;
    grid-gap: 3vw;
    grid-template-columns: repeat( auto-fit, minmax(200px, 1fr) );

    @media screen and (min-width: 600px) {
      grid-template-columns: repeat(3, 1fr);
    }
  }

  .block {
    display: inline-block;
    border-radius: 3px;
    background-color: white;
    color: gray;
    padding-top: 30px;
    padding-bottom: 30px;
    box-shadow: 1px 1px 1em rgba(0, 0, 0, 0.04);

    .label, .value {
      display: block;
      text-align: center;
    }

    .label {
      text-transform: uppercase;
      font-size: 0.8em;
    }

    .value {
      font-weight: bold;
      font-size: 1.5em;
      margin-bottom: 10px;
    }
  }

  .instance-stats-history {
    margin-top: 50px;
  }

  .empty-state {
    position: relative;
    top: -20px;
    display: flex;
    flex: 1;
    justify-content: center;
    align-items: center;
  }

</style>

<script lang="ts">
  import { Component, Vue, Watch } from 'vue-property-decorator'

  import { InstanceStats as InstanceStatsModel } from '../../../shared/models/instance-stats.model'
  import { GlobalStats } from '../../../shared/models/global-stats.model'
  import { getGlobalStatsHistory } from '../shared/instance-http'

  import * as bytes from 'bytes'
  import dayjs from 'dayjs'
  import InstanceStatsHistory from '@/components/InstanceStatsHistory.vue'

  @Component({
    components: {
      InstanceStatsHistory
    },
    filters: {
      formatNumber: (value: string) => value.toLocaleString(),

      formatBytes: (value: string) => bytes.format(parseInt(value, 10))
    },
    computed: {
      beforeDateDisplay: function () {
        if (!this.beforeDate) return 'now'
        return dayjs(this.beforeDate).format('dddd, MMMM D YYYY')
      }
    }
  })
  export default class InstanceStats extends Vue {
    stats: GlobalStats = null
    beforeDate: string

    @Watch('$route') onRouteChanged(to, from) {
      const newBeforeDate = to.query?.beforeDate as string
      if (newBeforeDate !== this.beforeDate) this.getStats(newBeforeDate)
      this.beforeDate = newBeforeDate
    }

    mounted () {
      this.getStats(this.$route?.query?.beforeDate as string)
    }

    async getStats (beforeDate?: string) {
      this.beforeDate = beforeDate || this.beforeDate
      const statsHistory = await getGlobalStatsHistory({ beforeDate })

      if (statsHistory.data.length > 0) {
        this.stats = statsHistory.data[0].stats
      } else {
        this.stats = null
      }
    }
  }
</script>
