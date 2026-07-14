const prisma = require('../lib/prisma');
const AppError = require('../utils/appError');

const normalizeInput = (value) => {
    if (value === null || value === undefined) {
        return null;
    }

    if (typeof value !== 'string') {
        return String(value);
    }

    const trimmed = value.trim();

    return trimmed.length > 0 ? trimmed : null;
};

const uniqueByOrder = (values) => {
    const unique = [];
    const seen = new Set();

    for (const value of values) {
        if (value === null || value === undefined) {
            continue;
        }

        if (!seen.has(value)) {
            seen.add(value);
            unique.push(value);
        }
    }

    return unique;
};

const buildResponse = (primaryContactId, contacts) => {
    const sorted = [...contacts].sort((a, b) => {
        if (a.linkPrecedence !== b.linkPrecedence) {
            return a.linkPrecedence === 'primary' ? -1 : 1;
        }

        const dateDiff = new Date(a.createdAt) - new Date(b.createdAt);
        if (dateDiff !== 0) {
            return dateDiff;
        }

        return a.id - b.id;
    });

    return {
        contact: {
            primaryContactId,
            emails: uniqueByOrder(sorted.map((contact) => contact.email)),
            phoneNumbers: uniqueByOrder(
                sorted.map((contact) => contact.phoneNumber)
            ),
            secondaryContactIds: sorted
                .filter((contact) => contact.linkPrecedence === 'secondary')
                .map((contact) => contact.id),
        },
    };
};

const fetchClusterContacts = async (primaryIds) => {
    return prisma.contact.findMany({
        where: {
            deletedAt: null,
            OR: [
                {
                    id: {
                        in: primaryIds,
                    },
                },
                {
                    linkedId: {
                        in: primaryIds,
                    },
                },
            ],
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
};

const identifyContact = async (payload) => {
    const email = normalizeInput(payload?.email);
    const phoneNumber = normalizeInput(payload?.phoneNumber);

    if (!email && !phoneNumber) {
        throw new AppError(
            'At least one of email or phoneNumber is required',
            400
        );
    }

    const directMatches = await prisma.contact.findMany({
        where: {
            deletedAt: null,
            OR: [
                ...(email ? [{ email }] : []),
                ...(phoneNumber ? [{ phoneNumber }] : []),
            ],
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    if (directMatches.length === 0) {
        const created = await prisma.contact.create({
            data: {
                email,
                phoneNumber,
                linkPrecedence: 'primary',
            },
        });

        return buildResponse(created.id, [created]);
    }

    const primaryIdSet = new Set();

    for (const match of directMatches) {
        if (match.linkPrecedence === 'primary') {
            primaryIdSet.add(match.id);
        } else if (match.linkedId) {
            primaryIdSet.add(match.linkedId);
        }
    }

    const initialPrimaryIds = Array.from(primaryIdSet);
    let clusterContacts = await fetchClusterContacts(initialPrimaryIds);

    const currentPrimaries = clusterContacts
        .filter((contact) => contact.linkPrecedence === 'primary')
        .sort((a, b) => {
            const dateDiff = new Date(a.createdAt) - new Date(b.createdAt);
            if (dateDiff !== 0) {
                return dateDiff;
            }
            return a.id - b.id;
        });

    const canonicalPrimary = currentPrimaries[0];
    const primariesToMerge = currentPrimaries.slice(1);

    if (primariesToMerge.length > 0) {
        await prisma.$transaction(async (tx) => {
            for (const primary of primariesToMerge) {
                await tx.contact.update({
                    where: { id: primary.id },
                    data: {
                        linkPrecedence: 'secondary',
                        linkedId: canonicalPrimary.id,
                    },
                });

                await tx.contact.updateMany({
                    where: {
                        linkedId: primary.id,
                    },
                    data: {
                        linkedId: canonicalPrimary.id,
                    },
                });
            }
        });

        clusterContacts = await fetchClusterContacts([canonicalPrimary.id]);
    }

    const emailExists = email
        ? clusterContacts.some((contact) => contact.email === email)
        : true;
    const phoneExists = phoneNumber
        ? clusterContacts.some((contact) => contact.phoneNumber === phoneNumber)
        : true;
    const hasNewInfo = (email && !emailExists) || (phoneNumber && !phoneExists);

    if (hasNewInfo) {
        await prisma.contact.create({
            data: {
                email,
                phoneNumber,
                linkPrecedence: 'secondary',
                linkedId: canonicalPrimary.id,
            },
        });

        clusterContacts = await fetchClusterContacts([canonicalPrimary.id]);
    }

    return buildResponse(canonicalPrimary.id, clusterContacts);
};

module.exports = {
    identifyContact,
};
