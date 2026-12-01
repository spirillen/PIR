import { Order, QueryTypes } from 'sequelize'
import { AllowNull, BelongsTo, Column, CreatedAt, DataType, ForeignKey, Model, Table, UpdatedAt } from 'sequelize-typescript'
import type { ServerStats } from '@peertube/peertube-types'
import { MAX_HISTORY_SIZE } from '../initializers/constants.js'
import { InstanceModel } from './instance.js'

@Table({
  tableName: 'history',
  indexes: [
    {
      // Also used by the FK cascade delete (leading column)
      fields: [ 'instanceId', 'createdAt' ]
    },
    {
      fields: [ 'createdAt' ]
    }
  ]
})
export class HistoryModel extends Model<Partial<HistoryModel>> {
  @AllowNull(false)
  @Column(DataType.JSONB)
  stats: ServerStats

  @CreatedAt
  createdAt: Date

  @UpdatedAt
  updatedAt: Date

  @ForeignKey(() => InstanceModel)
  @Column
  instanceId: number

  @BelongsTo(() => InstanceModel, {
    foreignKey: {
      allowNull: false
    },
    onDelete: 'cascade'
  })
  Instance: InstanceModel

  static addEntryIfNeeded (instanceId: number, stats: ServerStats) {
    // Only add 1 entry per day
    // Use a "createdAt" range (and not DATE("createdAt")) so the ("instanceId", "createdAt") index can be used
    const query = 'INSERT INTO "history" ("stats", "instanceId", "createdAt", "updatedAt") ' +
      'SELECT $stats::jsonb, $instanceId, now(), now() ' +
      'WHERE NOT EXISTS (' +
      'SELECT 1 FROM "history" ' +
      'WHERE "instanceId" = $instanceId AND "createdAt" >= CURRENT_DATE AND "createdAt" < CURRENT_DATE + 1' +
      ')'

    return HistoryModel.sequelize.query(query, {
      type: QueryTypes.INSERT,
      bind: { instanceId, stats: JSON.stringify(stats) }
    })
  }

  static getInstanceHistory (instanceId: number) {
    const query = {
      order: [ [ 'createdAt', 'DESC' ] ] as Order,
      limit: MAX_HISTORY_SIZE,
      where: {
        instanceId
      }
    }

    return HistoryModel.findAll(query)
  }

  static async getGlobalStatsHistory (options: {
    beforeDate?: string
    includeAll?: boolean
  }) {
    const { beforeDate, includeAll } = options

    const createdBefore = beforeDate
      ? '$beforeDate::date'
      : 'now()'

    const mainWhere = includeAll === true
      ? '"instance"."score" > 0 AND'
      : '"instance"."blacklisted" IS FALSE AND'

    // "stats" is compressed by PostgreSQL: use jsonb_to_record to decompress it only once per row
    // (each ->> operator would decompress the whole JSON again)
    const query = 'SELECT ' +
      'DATE("history"."createdAt") as "date", ' +
      'COUNT(*) as "totalInstances", ' +
      'SUM("s"."totalUsers") as "totalUsers", ' +
      'SUM("s"."totalLocalVideos") as "totalVideos", ' +
      'SUM("s"."totalLocalVideoComments") as "totalVideoComments", ' +
      'SUM("s"."totalLocalVideoViews") as "totalVideoViews", ' +
      'SUM("s"."totalLocalVideoFilesSize") as "totalVideoFilesSize", ' +
      'SUM("s"."totalDailyActiveUsers") as "totalDailyActiveUsers", ' +
      'SUM("s"."totalWeeklyActiveUsers") as "totalWeeklyActiveUsers", ' +
      'SUM("s"."totalMonthlyActiveUsers") as "totalMonthlyActiveUsers" ' +
      'FROM "history" ' +
      'INNER JOIN "instance" ON "history"."instanceId" = "instance"."id" ' +
      'CROSS JOIN LATERAL jsonb_to_record("history"."stats") AS "s"(' +
      '"totalUsers" integer, "totalLocalVideos" integer, "totalLocalVideoComments" integer, ' +
      '"totalLocalVideoViews" bigint, "totalLocalVideoFilesSize" bigint, "totalDailyActiveUsers" integer, ' +
      '"totalWeeklyActiveUsers" integer, "totalMonthlyActiveUsers" integer' +
      ') ' +
      `WHERE ${mainWhere} ` +
      `"history"."createdAt" < ${createdBefore} ` +
      `AND "history"."createdAt" > ${createdBefore} - interval '${MAX_HISTORY_SIZE} day' ` +
      'GROUP BY DATE("history"."createdAt") ' +
      'ORDER BY DATE("history"."createdAt") DESC'

    return InstanceModel.sequelize.query(query, {
      type: QueryTypes.SELECT,
      bind: beforeDate
        ? { beforeDate }
        : undefined
    })
      .then((results: any[]) =>
        results.map(res => ({
          date: res.date,
          stats: {
            totalInstances: res.totalInstances,
            totalUsers: res.totalUsers,
            totalDailyActiveUsers: res.totalDailyActiveUsers,
            totalWeeklyActiveUsers: res.totalWeeklyActiveUsers,
            totalMonthlyActiveUsers: res.totalMonthlyActiveUsers,
            totalVideos: res.totalVideos,
            totalVideoComments: res.totalVideoComments,
            totalVideoViews: +res.totalVideoViews,
            totalVideoFilesSize: +res.totalVideoFilesSize
          }
        }))
      )
  }

  toFormattedJSON () {
    return {
      date: this.createdAt.toISOString().split('T')[0],

      stats: {
        totalUsers: this.stats.totalUsers,
        totalVideos: this.stats.totalVideos,
        totalLocalVideos: this.stats.totalLocalVideos,
        totalInstanceFollowers: this.stats.totalInstanceFollowers,
        totalInstanceFollowing: this.stats.totalInstanceFollowing
      }
    }
  }
}
