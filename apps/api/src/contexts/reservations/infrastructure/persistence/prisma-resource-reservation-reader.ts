import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../../../shared/infrastructure/database/prisma.service.js";

import { ReservableResource, ResourceReservationReader } from "../../application/contracts/resource-reservation-reader.js";

@Injectable()
export class PrismaResourceReservationReader implements ResourceReservationReader {

    constructor( private readonly prisma : PrismaService ) {}

    async findById(resourceId: string): Promise<ReservableResource | null> {

        const resource = await this.prisma.resource.findUnique({
            where: {
                id: resourceId,
            },
            select: {
                id: true,
                name: true,
                status: true,
                categoryId: true,
                location: true,
                category: {
                select: {
                    label: true,
                    svgKey: true,
                },
                },
            },
        });

        if( !resource ) {
            return null;
        }

        return {
            resourceId      : resource.id,
            name            : resource.name,
            status          : resource.status,
            categoryId      : resource.categoryId,
            categoryLabel   : resource.category.label,
            svgKey          : resource.category.svgKey,
            location        : resource.location,
        };
    }   
}
