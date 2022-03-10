<template>
  <canvas :id="name" />
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue'
import {
  Chart,
  ChartData,
  ChartConfiguration,
  TooltipItem,
  LineController,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js'
import { formatBytes, formatNumber } from '@/shared/utils'

export default defineComponent({
  props: {
    name: String,
    type: String as PropType<'bytes' | 'number'>,
    data: Object as PropType<ChartData<'line'>>
  },

  mounted () {
    Chart.register(LineController, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend)

    const config: ChartConfiguration = {
      type: 'line' as const,
      data: this.data,
      options: {
        responsive: true,
        plugins: {
          title: {
            display: false
          },
          legend: {
            display: true,
          },
          tooltip: {
            intersect: false,
            callbacks: {
              label: (tooltip: TooltipItem<any>) => {
                const value = tooltip.raw as number

                if (this.type === 'bytes') {
                  return formatBytes(value)
                }

                return formatNumber(value)
              }
            }
          }
        },
        scales: {
          x: {
            display: true
          },
          y: {
            min: 0,
            max: this.getMax(),
            ticks: {
              callback: (value: number) => {
                if (this.type === 'bytes') {
                  return formatBytes(value)
                }

                return formatNumber(value)
              }
            }
          }
        }
      }
    }

    new Chart(
      document.getElementById(this.name) as HTMLCanvasElement,
      config
    )
  },

  methods: {
    getMax () {
      const max = Math.max(...this.data.datasets[0].data as number[])

      return max * 1.4
    }
  }
})
</script>
