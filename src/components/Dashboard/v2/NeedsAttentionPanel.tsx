import { useMemo, useState, useEffect } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";

import type { ProjectApiResponse } from "../../../api/projects";
import type { DesignReviewApiResponse } from "../../../api/designReviews";
import type { TransferApiResponse } from "../../../api/transfers";

const MS_PER_HOUR = 3_600_000;

function projectName(p: ProjectApiResponse) {
  return p.projectName ?? p.projectCode ?? p._id.slice(-6);
}

function joinNames(names: string[], max = 4) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return rest > 0 ? `${shown.join(", ")} +${rest} more` : shown.join(", ");
}

interface AttentionItem {
  key: string;
  count: number;
  keyword: string;
  suffix: string;
  keywordColor: string;
  names: string;
}

interface NeedsAttentionPanelProps {
  projects: ProjectApiResponse[];
  designReviews: DesignReviewApiResponse[];
  transfers: TransferApiResponse[];
}

export const NeedsAttentionPanel = ({
  projects,
  designReviews,
  transfers,
}: NeedsAttentionPanelProps) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const items = useMemo<AttentionItem[]>(() => {
    const done = ["COMPLETED", "DELIVERED", "ARCHIVED"];

    const overdue = projects.filter((p) => {
      if (done.includes((p.status ?? "").toUpperCase())) return false;
      const d = p.deadline ? new Date(p.deadline) : null;
      return d && !isNaN(d.getTime()) && d.getTime() < now;
    });

    const awaitingApproval = designReviews.filter(
      (r) =>
        r.status === "IN_REVIEW" &&
        now - new Date(r.submittedAt).getTime() >= 48 * MS_PER_HOUR,
    );
    const awaitingProjectNames = [
      ...new Set(
        awaitingApproval.map((r) => {
          const p = r.project;
          return typeof p === "string"
            ? p.slice(-6)
            : (p?.projectName ?? p?._id?.slice(-6) ?? "");
        }),
      ),
    ];

    const idle = projects.filter((p) => {
      const active = ["ACTIVE", "PENDING", "NOT_STARTED"];
      if (!active.includes((p.status ?? "").toUpperCase())) return false;
      const updated = p.updatedAt ? new Date(p.updatedAt).getTime() : null;
      return updated && now - updated >= 3 * 24 * MS_PER_HOUR;
    });

    const unacked = transfers.filter((t) => {
      const s = (t.status ?? "").toUpperCase();
      return (
        (s === "PENDING" || s === "IN_TRANSIT") &&
        now - new Date(t.createdAt).getTime() >= 24 * MS_PER_HOUR
      );
    });

    return [
      {
        key: "overdue",
        count: overdue.length,
        keyword: "overdue",
        suffix: "yesterday",
        keywordColor: "#DC3A3A",
        names: joinNames(overdue.map(projectName)),
      },
      {
        key: "approval",
        count: awaitingApproval.length,
        keyword: "awaiting approval",
        suffix: "for 48h+",
        keywordColor: "#C98A00",
        names: joinNames(awaitingProjectNames),
      },
      {
        key: "idle",
        count: idle.length,
        keyword: "idle",
        suffix: "3+ days",
        keywordColor: "#C98A00",
        names: joinNames(
          idle.map((p) => {
            const days = p.updatedAt
              ? Math.floor((now - new Date(p.updatedAt).getTime()) / (24 * MS_PER_HOUR))
              : 0;
            return `${projectName(p)} (${days}d)`;
          }),
        ),
      },
      {
        key: "unacked",
        count: unacked.length,
        keyword: "not acknowledged",
        suffix: "after 24h",
        keywordColor: "#C98A00",
        names: "Receiving workstations have not confirmed receipt",
      },
    ];
  }, [projects, designReviews, transfers, now]);


  return (
    <Box
      border="1px solid"
      borderColor="#D2D9E480"
      borderRadius="12px"
      p={5}
      bg="white"
      h="100%"
      display="flex"
      flexDirection="column"
    >
      <Flex justify="space-between" align="center" mb={5}>
        <Text
          fontSize="13px"
          fontWeight={600}
          color="#5E7490"
          letterSpacing="0.08em"
        >
          NEEDS ATTENTION
        </Text>
      </Flex>

      <Flex flexDirection="column" gap={5} flex="1">
          {items.map((item) => (
            <Box
              key={item.key}
              borderBottom="1px solid"
              borderColor="#E7EBF0"
              _last={{ borderBottom: "none" }}
              pb={3}
            >
              <Text
                fontSize="16px"
                fontWeight={600}
                color="#223E58"
                lineHeight="1.4"
              >
                {item.key === "unacked" ? (
                  <>
                    {item.count}{" transfers "}
                    <Text as="span" color={item.keywordColor}>{item.keyword}</Text>
                    {" "}{item.suffix}
                  </>
                ) : (
                  <>
                    {item.count}{" "}{item.count === 1 ? "project" : "projects"}{" "}
                    <Text as="span" color={item.keywordColor}>{item.keyword}</Text>
                    {item.suffix ? ` ${item.suffix}` : ""}
                  </>
                )}
              </Text>
              {item.names && (
                <Text fontSize="14px" color="#5E7490" mt={1} lineHeight="1.7" lineClamp={2}>
                  {item.names}
                </Text>
              )}
            </Box>
          ))}
      </Flex>
    </Box>
  );
};
