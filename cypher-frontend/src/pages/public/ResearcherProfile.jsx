import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { usersApi } from '../../api'
import { EmptyState } from '../../components/common'
import { PremiumShimmer } from '../../components/PremiumUI'
import { motion } from 'framer-motion'
import { fadeUp, staggerContainer, staggerItem, viewportOnce } from '../../utils/motionVariants'
import { Shield, Star, Globe, Trophy, Crown, CheckCircle2 } from 'lucide-react'

const MotionDiv = motion.div
const MotionSpan = motion.span

const BADGE_STYLES = {
  Platinum: { color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/25', icon: Crown },
  Gold: { color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/25', icon: Trophy },
  Silver: { color: 'text-zinc-300', bg: 'bg-zinc-400/10 border-zinc-400/30', icon: Star },
  Bronze: { color: 'text-amber-600', bg: 'bg-amber-600/10 border-amber-600/30', icon: Shield },
}

export default function ResearcherProfile() {
  const { id } = useParams()

  const { data, isLoading, isError } = useQuery({
    queryKey: ['publicProfile', id],
    queryFn: () => usersApi.getPublicProfile(id).then(r => r.data),
    retry: false,
  })

  const { data: certs = [] } = useQuery({
    queryKey: ['researcherCerts', id],
    queryFn: () => usersApi.getResearcherCertifications(id).then(r => r.data),
    retry: false,
    select: d => Array.isArray(d) ? d : [],
  })

  if (isLoading) return (
    <div className="min-h-screen bg-[#08090a] p-8 max-w-3xl mx-auto space-y-6">
      <PremiumShimmer className="h-48 rounded-[24px]" />
      <PremiumShimmer className="h-32 rounded-[24px]" />
    </div>
  )

  if (isError || !data) return (
    <div className="min-h-screen bg-[#08090a] flex items-center justify-center">
      <EmptyState icon={Shield} title="Profile Not Found" description="This researcher's profile is private or doesn't exist." />
    </div>
  )

  const badge = BADGE_STYLES[data.badge_tier] || BADGE_STYLES.Bronze
  const BadgeIcon = badge.icon

  return (
    <div className="min-h-screen bg-[#08090a] py-16 px-4">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header card */}
        <MotionDiv variants={fadeUp} initial="hidden" animate="visible"
          className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-8">
          <div className="flex items-start gap-6">
            <div className="h-20 w-20 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold text-3xl shrink-0">
              {data.username?.[0]?.toUpperCase() || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold text-white">@{data.username}</h1>
                <span className={`flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-medium uppercase tracking-wider ${badge.bg} ${badge.color}`}>
                  <BadgeIcon className="h-3 w-3" /> {data.badge_tier}
                </span>
              </div>
              {data.country && <p className="text-sm text-zinc-500 mt-1 flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> {data.country}</p>}
              {data.bio && <p className="text-sm text-zinc-400 mt-3 leading-relaxed">{data.bio}</p>}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/5">
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-400">{data.reputation_score?.toFixed(0) || 0}</div>
              <div className="text-xs font-medium text-zinc-600 uppercase tracking-wider mt-1">Reputation</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-emerald-400">{data.resolved_count || 0}</div>
              <div className="text-xs font-medium text-zinc-600 uppercase tracking-wider mt-1">Resolved</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400">{certs.length}</div>
              <div className="text-xs font-medium text-zinc-600 uppercase tracking-wider mt-1">Certifications</div>
            </div>
          </div>
        </MotionDiv>

        {/* Skills */}
        {data.skills?.length > 0 && (
          <MotionDiv variants={fadeUp} initial="hidden" whileInView="visible" viewport={viewportOnce}
            className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6">
            <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-4">Skills</h2>
            <MotionDiv variants={staggerContainer} initial="hidden" whileInView="visible" viewport={viewportOnce} className="flex flex-wrap gap-2">
              {data.skills.map(skill => (
                <MotionSpan key={skill} variants={staggerItem} className="px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs font-medium text-indigo-400">
                  {skill}
                </MotionSpan>
              ))}
            </MotionDiv>
          </MotionDiv>
        )}

        {/* Certifications */}
        {certs.length > 0 && (
          <MotionDiv variants={fadeUp} initial="hidden" whileInView="visible" viewport={viewportOnce}
            className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6">
            <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-4">Certifications</h2>
            <MotionDiv variants={staggerContainer} initial="hidden" whileInView="visible" viewport={viewportOnce} className="space-y-3">
              {certs.map(cert => (
                <MotionDiv key={cert.cert_id} variants={staggerItem} className="flex items-center gap-3 p-3 bg-white/[0.03] border border-white/5 rounded-xl">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-white">{cert.certification_type}</div>
                    <div className="text-xs text-zinc-600 font-medium mt-0.5">
                      Earned {new Date(cert.earned_at).toLocaleDateString()}
                    </div>
                  </div>
                </MotionDiv>
              ))}
            </MotionDiv>
          </MotionDiv>
        )}
      </div>
    </div>
  )
}
